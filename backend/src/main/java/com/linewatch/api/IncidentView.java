package com.linewatch.api;

import com.linewatch.incident.Incident;
import com.linewatch.incident.IncidentKind;
import com.linewatch.incident.IncidentStatus;
import com.linewatch.incident.Severity;
import com.linewatch.telemetry.MetricType;
import java.time.Instant;

public record IncidentView(
        Long id,
        String unitId,
        MetricType metric,
        IncidentKind kind,
        Severity severity,
        IncidentStatus status,
        String message,
        double triggerValue,
        Instant createdAt,
        Instant acknowledgedAt,
        String acknowledgedBy,
        Instant resolvedAt,
        long version) {

    public static IncidentView of(Incident i) {
        return new IncidentView(i.getId(), i.getUnitId(), i.getMetric(), i.getKind(), i.getSeverity(),
                i.getStatus(), i.getMessage(), i.getTriggerValue(), i.getCreatedAt(), i.getAcknowledgedAt(),
                i.getAcknowledgedBy(), i.getResolvedAt(), i.getVersion());
    }
}
