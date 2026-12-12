package com.linewatch.telemetry;

import java.time.Instant;

/** A single sensor measurement. */
public record Reading(String unitId, MetricType metric, double value, Instant recordedAt) {

    public ChannelKey channel() {
        return new ChannelKey(unitId, metric);
    }
}
