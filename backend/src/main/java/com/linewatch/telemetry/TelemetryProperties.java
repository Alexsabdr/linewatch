package com.linewatch.telemetry;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * @param windowSize      how many recent readings per channel are kept in memory
 * @param offlineAfter    a unit with no readings for this long is shown as offline
 * @param flushBatchSize  readings are written to the database in batches of this size
 */
@ConfigurationProperties(prefix = "linewatch.telemetry")
public record TelemetryProperties(
        @DefaultValue("240") int windowSize,
        @DefaultValue("5s") Duration offlineAfter,
        @DefaultValue("500") int flushBatchSize) {
}
