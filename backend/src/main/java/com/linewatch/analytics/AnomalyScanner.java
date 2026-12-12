package com.linewatch.analytics;

import com.linewatch.incident.IncidentService;
import com.linewatch.telemetry.ChannelKey;
import com.linewatch.telemetry.Reading;
import com.linewatch.telemetry.TelemetryBuffer;
import com.linewatch.unit.LineCatalog;
import com.linewatch.unit.MetricChannel;
import java.util.List;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * Periodically sends the recent window of every channel to the detector. Threshold alarms catch values
 * that are out of range; the detector catches signals that are in range but behave unusually.
 */
public class AnomalyScanner {

    /** Only anomalies among the freshest points matter: older ones were reported by earlier scans. */
    private static final int FRESH_TAIL = 8;

    private final LineCatalog catalog;
    private final TelemetryBuffer buffer;
    private final AnomalyClient client;
    private final IncidentService incidents;
    private final int minPoints;

    public AnomalyScanner(LineCatalog catalog, TelemetryBuffer buffer, AnomalyClient client,
                          IncidentService incidents, int minPoints) {
        this.catalog = catalog;
        this.buffer = buffer;
        this.client = client;
        this.incidents = incidents;
        this.minPoints = minPoints;
    }

    @Scheduled(fixedDelayString = "${linewatch.analytics.scan-interval:10s}", initialDelay = 15_000)
    public void scan() {
        for (MetricChannel channel : catalog.channels()) {
            ChannelKey key = new ChannelKey(channel.getUnitId(), channel.getMetric());
            List<Reading> window = buffer.window(key);
            if (window.size() < minPoints) {
                continue;
            }
            List<Double> values = window.stream().map(Reading::value).toList();
            client.detect(key.unitId(), key.metric(), values)
                    .filter(result -> result.lastPointsAnomalous(values.size(), FRESH_TAIL))
                    .ifPresent(result -> incidents.onAnomaly(key, values.getLast(), result.maxScore()));
        }
    }
}
