package com.linewatch.incident;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.linewatch.incident.IncidentChangedEvent.Change;
import com.linewatch.telemetry.ChannelKey;
import com.linewatch.telemetry.MetricType;
import com.linewatch.telemetry.ThresholdEvaluator.Direction;
import com.linewatch.telemetry.ThresholdEvaluator.Violation;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

@ExtendWith(MockitoExtension.class)
class IncidentServiceTest {

    private static final ChannelKey PRESSURE = new ChannelKey("press-1", MetricType.PRESSURE);
    private static final Instant NOW = Instant.parse("2026-12-01T10:00:00Z");
    private static final Violation WARN = new Violation(Severity.WARNING, Direction.HIGH, 210);
    private static final Violation CRIT = new Violation(Severity.CRITICAL, Direction.HIGH, 230);

    @Mock
    private IncidentRepository repository;
    @Mock
    private ApplicationEventPublisher events;

    private IncidentService service;

    @BeforeEach
    void setUp() {
        service = new IncidentService(repository, events, Clock.fixed(NOW, ZoneOffset.UTC), 3);
    }

    @Test
    void opensIncidentOnFirstViolation() {
        noActive(IncidentKind.THRESHOLD);
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        service.onViolation(PRESSURE, WARN, 215);

        var saved = ArgumentCaptor.forClass(Incident.class);
        verify(repository).save(saved.capture());
        assertThat(saved.getValue().getSeverity()).isEqualTo(Severity.WARNING);
        assertThat(saved.getValue().getCreatedAt()).isEqualTo(NOW);
        assertThat(publishedChange()).isEqualTo(Change.OPENED);
    }

    @Test
    void escalatesActiveIncidentInsteadOfOpeningAnother() {
        Incident active = incident(Severity.WARNING);
        activeIs(IncidentKind.THRESHOLD, active);

        service.onViolation(PRESSURE, CRIT, 240);

        verify(repository, never()).save(any());
        assertThat(active.getSeverity()).isEqualTo(Severity.CRITICAL);
        assertThat(publishedChange()).isEqualTo(Change.ESCALATED);
    }

    @Test
    void sameSeverityDoesNotPublishAnything() {
        activeIs(IncidentKind.THRESHOLD, incident(Severity.WARNING));

        service.onViolation(PRESSURE, WARN, 212);

        verify(events, never()).publishEvent(any());
    }

    @Test
    void resolvesOnlyAfterEnoughNormalReadings() {
        Incident active = incident(Severity.WARNING);
        activeIs(IncidentKind.THRESHOLD, active);

        service.onNormal(PRESSURE);
        service.onNormal(PRESSURE);
        assertThat(active.isActive()).isTrue();

        service.onNormal(PRESSURE);
        assertThat(active.getStatus()).isEqualTo(IncidentStatus.RESOLVED);
        assertThat(active.getResolvedAt()).isEqualTo(NOW);
    }

    @Test
    void violationResetsTheRecoveryStreak() {
        Incident active = incident(Severity.WARNING);
        activeIs(IncidentKind.THRESHOLD, active);

        service.onNormal(PRESSURE);
        service.onNormal(PRESSURE);
        service.onViolation(PRESSURE, WARN, 214);
        service.onNormal(PRESSURE);
        service.onNormal(PRESSURE);

        assertThat(active.isActive()).isTrue();
    }

    @Test
    void anomalyIsNotDuplicated() {
        activeIs(IncidentKind.ANOMALY, incident(Severity.WARNING));

        service.onAnomaly(PRESSURE, 190, 0.8);

        verify(repository, never()).save(any());
    }

    @Test
    void unknownIncidentIsReported() {
        when(repository.findById(42L)).thenReturn(Optional.empty());
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> service.acknowledge(42L, "Иванов"))
                .isInstanceOf(IncidentNotFoundException.class);
    }

    private void noActive(IncidentKind kind) {
        when(repository.findFirstByUnitIdAndMetricAndKindAndStatusNot(
                PRESSURE.unitId(), PRESSURE.metric(), kind, IncidentStatus.RESOLVED)).thenReturn(Optional.empty());
    }

    private void activeIs(IncidentKind kind, Incident incident) {
        when(repository.findFirstByUnitIdAndMetricAndKindAndStatusNot(
                PRESSURE.unitId(), PRESSURE.metric(), kind, IncidentStatus.RESOLVED)).thenReturn(Optional.of(incident));
    }

    private Change publishedChange() {
        var event = ArgumentCaptor.forClass(IncidentChangedEvent.class);
        verify(events).publishEvent(event.capture());
        return event.getValue().change();
    }

    private static Incident incident(Severity severity) {
        return new Incident("press-1", MetricType.PRESSURE, IncidentKind.THRESHOLD, severity, "msg", 212, NOW);
    }
}
