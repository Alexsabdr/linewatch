package com.linewatch.incident;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Counters for the dashboard header: how many incidents are open and where they come from. */
@Service
public class IncidentStatsService {

    private final IncidentRepository incidents;
    private final Clock clock;

    public IncidentStatsService(IncidentRepository incidents, Clock clock) {
        this.incidents = incidents;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public IncidentStats lastDay() {
        Instant since = clock.instant().minus(Duration.ofDays(1));
        var filter = new IncidentFilter(null, null, null, null, null, since, null, null);
        List<Incident> recent = incidents.findAll(filter.toSpecification());

        Map<Severity, Long> bySeverity = new EnumMap<>(Severity.class);
        Map<String, Long> byUnit = new TreeMap<>();
        Map<String, long[]> hourly = new TreeMap<>();
        for (Incident incident : recent) {
            bySeverity.merge(incident.getSeverity(), 1L, Long::sum);
            byUnit.merge(incident.getUnitId(), 1L, Long::sum);
            // Bucket 0 is the oldest hour of the last 24, bucket 23 the current one.
            int bucket = (int) Math.min(23, Duration.between(since, incident.getCreatedAt()).toHours());
            hourly.computeIfAbsent(incident.getUnitId(), k -> new long[24])[bucket]++;
        }
        return new IncidentStats(
                incidents.countByStatus(IncidentStatus.OPEN),
                incidents.countByStatus(IncidentStatus.ACKNOWLEDGED),
                recent.size(), bySeverity, byUnit, hourly);
    }

    public record IncidentStats(long open, long acknowledged, long lastDayTotal,
                                Map<Severity, Long> lastDayBySeverity, Map<String, Long> lastDayByUnit,
                                Map<String, long[]> lastDayHourly) {
    }
}
