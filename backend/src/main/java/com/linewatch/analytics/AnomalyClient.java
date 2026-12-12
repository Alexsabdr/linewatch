package com.linewatch.analytics;

import com.linewatch.telemetry.MetricType;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** HTTP client of the analytics service. Any failure yields an empty result instead of an exception. */
public class AnomalyClient {

    private static final Logger log = LoggerFactory.getLogger(AnomalyClient.class);

    private final RestClient http;

    public AnomalyClient(RestClient.Builder builder, AnalyticsProperties properties) {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(properties.timeout());
        factory.setReadTimeout(properties.timeout());
        this.http = builder.baseUrl(properties.url()).requestFactory(factory).build();
    }

    public Optional<DetectionResult> detect(String unitId, MetricType metric, List<Double> values) {
        try {
            return Optional.ofNullable(http.post()
                    .uri("/api/v1/detect")
                    .body(new DetectionRequest(unitId, metric.name(), values))
                    .retrieve()
                    .body(DetectionResult.class));
        } catch (RestClientException e) {
            log.warn("Anomaly detection unavailable for {}/{}: {}", unitId, metric, e.getMessage());
            return Optional.empty();
        }
    }

    public record DetectionRequest(String unitId, String metric, List<Double> values) {
    }

    /** Indices refer to the request values; scores are in [0, 1], higher means more anomalous. */
    public record DetectionResult(List<Integer> anomalies, List<Double> scores) {

        public boolean lastPointsAnomalous(int size, int tail) {
            return anomalies != null && anomalies.stream().anyMatch(i -> i >= size - tail);
        }

        public double maxScore() {
            return scores == null ? 0 : scores.stream().mapToDouble(Double::doubleValue).max().orElse(0);
        }
    }
}
