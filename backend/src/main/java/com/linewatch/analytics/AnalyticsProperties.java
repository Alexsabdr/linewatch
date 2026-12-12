package com.linewatch.analytics;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * @param enabled    call the anomaly detection service
 * @param url        base URL of the Python analytics service
 * @param timeout    per-request timeout; detection is advisory, so it must never slow the line down
 * @param minPoints  do not ask for detection until a channel has this many readings
 */
@ConfigurationProperties(prefix = "linewatch.analytics")
public record AnalyticsProperties(
        @DefaultValue("false") boolean enabled,
        @DefaultValue("http://localhost:8000") String url,
        @DefaultValue("2s") Duration timeout,
        @DefaultValue("60") int minPoints) {
}
