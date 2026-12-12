package com.linewatch.telemetry;

/** Identifies one sensor channel: a unit and the quantity it measures. */
public record ChannelKey(String unitId, MetricType metric) {
}
