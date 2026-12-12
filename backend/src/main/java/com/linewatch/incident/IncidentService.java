package com.linewatch.incident;

import com.linewatch.incident.IncidentChangedEvent.Change;
import com.linewatch.telemetry.ChannelKey;
import com.linewatch.telemetry.ThresholdEvaluator.Violation;
import java.time.Clock;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Opens, escalates and closes incidents. A threshold incident is closed automatically only after the
 * channel has stayed in range for {@code recoverAfter} consecutive readings: without this hysteresis a
 * value hovering around a limit would flood the journal with open/close pairs.
 */
@Service
public class IncidentService {

    private final IncidentRepository incidents;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final int recoverAfter;
    private final Map<ChannelKey, Integer> normalStreak = new ConcurrentHashMap<>();

    public IncidentService(IncidentRepository incidents, ApplicationEventPublisher events, Clock clock,
                           @Value("${linewatch.incidents.recover-after:20}") int recoverAfter) {
        this.incidents = incidents;
        this.events = events;
        this.clock = clock;
        this.recoverAfter = recoverAfter;
    }

    @Transactional
    public void onViolation(ChannelKey channel, Violation violation, double value) {
        normalStreak.remove(channel);
        String message = violation.describe(channel.metric(), value);
        incidents.findFirstByUnitIdAndMetricAndKindAndStatusNot(
                        channel.unitId(), channel.metric(), IncidentKind.THRESHOLD, IncidentStatus.RESOLVED)
                .ifPresentOrElse(
                        active -> {
                            if (active.escalate(violation.severity(), value, message)) {
                                events.publishEvent(new IncidentChangedEvent(active, Change.ESCALATED));
                            }
                        },
                        () -> open(channel, IncidentKind.THRESHOLD, violation.severity(), message, value));
    }

    @Transactional
    public void onNormal(ChannelKey channel) {
        int streak = normalStreak.merge(channel, 1, Integer::sum);
        if (streak < recoverAfter) {
            return;
        }
        normalStreak.remove(channel);
        incidents.findFirstByUnitIdAndMetricAndKindAndStatusNot(
                        channel.unitId(), channel.metric(), IncidentKind.THRESHOLD, IncidentStatus.RESOLVED)
                .ifPresent(active -> {
                    active.resolve(clock.instant());
                    events.publishEvent(new IncidentChangedEvent(active, Change.RESOLVED));
                });
    }

    /** Opens an anomaly incident unless one is already active for the channel. */
    @Transactional
    public void onAnomaly(ChannelKey channel, double value, double score) {
        boolean alreadyActive = incidents.findFirstByUnitIdAndMetricAndKindAndStatusNot(
                channel.unitId(), channel.metric(), IncidentKind.ANOMALY, IncidentStatus.RESOLVED).isPresent();
        if (!alreadyActive) {
            String message = String.format(Locale.forLanguageTag("ru"), "Нетипичное поведение сигнала (оценка аномальности %.2f)", score);
            open(channel, IncidentKind.ANOMALY, Severity.WARNING, message, value);
        }
    }

    @Transactional
    public Incident acknowledge(Long id, String operator) {
        Incident incident = get(id);
        incident.acknowledge(operator, clock.instant());
        events.publishEvent(new IncidentChangedEvent(incident, Change.ACKNOWLEDGED));
        return incident;
    }

    @Transactional
    public Incident resolve(Long id) {
        Incident incident = get(id);
        incident.resolve(clock.instant());
        events.publishEvent(new IncidentChangedEvent(incident, Change.RESOLVED));
        return incident;
    }

    @Transactional(readOnly = true)
    public Incident get(Long id) {
        return incidents.findById(id).orElseThrow(() -> new IncidentNotFoundException(id));
    }

    private void open(ChannelKey channel, IncidentKind kind, Severity severity, String message, double value) {
        Incident incident = incidents.save(new Incident(
                channel.unitId(), channel.metric(), kind, severity, message, value, clock.instant()));
        events.publishEvent(new IncidentChangedEvent(incident, Change.OPENED));
    }
}
