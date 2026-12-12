package com.linewatch.line;

import com.linewatch.incident.Incident;
import com.linewatch.incident.IncidentRepository;
import com.linewatch.incident.IncidentStatus;
import com.linewatch.incident.Severity;
import com.linewatch.telemetry.ChannelKey;
import com.linewatch.telemetry.MetricType;
import com.linewatch.telemetry.Reading;
import com.linewatch.telemetry.TelemetryBuffer;
import com.linewatch.telemetry.TelemetryProperties;
import com.linewatch.unit.LineCatalog;
import com.linewatch.unit.MetricChannel;
import com.linewatch.unit.ProductionUnit;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Builds a {@link LineSnapshot}: latest values come from the in-memory buffer, the status of a unit is
 * the worst severity among its active incidents, or OFFLINE if the unit has gone silent.
 */
@Service
public class LineStateService {

    private final LineCatalog catalog;
    private final TelemetryBuffer buffer;
    private final IncidentRepository incidents;
    private final TelemetryProperties properties;
    private final Clock clock;

    public LineStateService(LineCatalog catalog, TelemetryBuffer buffer, IncidentRepository incidents,
                            TelemetryProperties properties, Clock clock) {
        this.catalog = catalog;
        this.buffer = buffer;
        this.incidents = incidents;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public LineSnapshot snapshot() {
        Instant now = clock.instant();
        List<Incident> active = incidents.findAllByStatusNot(IncidentStatus.RESOLVED);
        Map<String, Severity> worstByUnit = active.stream().collect(Collectors.toMap(
                Incident::getUnitId, Incident::getSeverity, (a, b) -> a.compareTo(b) >= 0 ? a : b));

        List<LineSnapshot.UnitState> states = new ArrayList<>();
        for (ProductionUnit unit : catalog.units()) {
            states.add(new LineSnapshot.UnitState(unit.getId(), status(unit, worstByUnit, now), values(unit)));
        }
        int open = (int) active.stream().filter(i -> i.getStatus() == IncidentStatus.OPEN).count();
        return new LineSnapshot(now, states, open);
    }

    private UnitStatus status(ProductionUnit unit, Map<String, Severity> worstByUnit, Instant now) {
        boolean silent = buffer.lastSeen(unit.getId())
                .map(seen -> seen.plus(properties.offlineAfter()).isBefore(now))
                .orElse(true);
        if (silent) {
            return UnitStatus.OFFLINE;
        }
        Severity worst = worstByUnit.get(unit.getId());
        if (worst == null) {
            return UnitStatus.OK;
        }
        return worst == Severity.CRITICAL ? UnitStatus.CRITICAL : UnitStatus.WARNING;
    }

    private Map<MetricType, Double> values(ProductionUnit unit) {
        Map<MetricType, Double> values = new EnumMap<>(MetricType.class);
        for (MetricChannel channel : catalog.channelsOf(unit.getId())) {
            buffer.latest(new ChannelKey(unit.getId(), channel.getMetric()))
                    .map(Reading::value)
                    .ifPresent(v -> values.put(channel.getMetric(), v));
        }
        return values;
    }
}
