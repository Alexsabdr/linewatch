package com.linewatch.analytics;

import com.linewatch.incident.IncidentService;
import com.linewatch.telemetry.TelemetryBuffer;
import com.linewatch.unit.LineCatalog;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

/** The detector is optional: without the Python service the line works on threshold alarms only. */
@Configuration
@EnableConfigurationProperties(AnalyticsProperties.class)
@ConditionalOnProperty(prefix = "linewatch.analytics", name = "enabled", havingValue = "true")
public class AnalyticsConfig {

    @Bean
    AnomalyClient anomalyClient(RestClient.Builder builder, AnalyticsProperties properties) {
        return new AnomalyClient(builder, properties);
    }

    @Bean
    AnomalyScanner anomalyScanner(LineCatalog catalog, TelemetryBuffer buffer, AnomalyClient client,
                                  IncidentService incidents, AnalyticsProperties properties) {
        return new AnomalyScanner(catalog, buffer, client, incidents, properties.minPoints());
    }
}
