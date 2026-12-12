package com.linewatch.line;

import com.linewatch.telemetry.MetricType;
import java.time.Instant;
import java.util.List;
import java.util.Map;

/** State of the whole line at one moment: sent to the screens several times a second. */
public record LineSnapshot(Instant at, List<UnitState> units, int openIncidents) {

    public record UnitState(String unitId, UnitStatus status, Map<MetricType, Double> values) {
    }
}
