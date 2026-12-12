package com.linewatch.incident;

import com.linewatch.telemetry.MetricType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;

/**
 * An entry of the incident journal. State changes go through the methods below so that
 * the lifecycle OPEN → ACKNOWLEDGED → RESOLVED cannot be skipped or reversed.
 */
@Entity
@Table(name = "incidents")
public class Incident {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "unit_id", nullable = false)
    private String unitId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MetricType metric;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private IncidentKind kind;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Severity severity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private IncidentStatus status = IncidentStatus.OPEN;

    @Column(nullable = false)
    private String message;

    @Column(name = "trigger_value", nullable = false)
    private double triggerValue;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "acknowledged_at")
    private Instant acknowledgedAt;

    @Column(name = "acknowledged_by")
    private String acknowledgedBy;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Version
    private long version;

    protected Incident() {
    }

    public Incident(String unitId, MetricType metric, IncidentKind kind, Severity severity,
                    String message, double triggerValue, Instant createdAt) {
        this.unitId = unitId;
        this.metric = metric;
        this.kind = kind;
        this.severity = severity;
        this.message = message;
        this.triggerValue = triggerValue;
        this.createdAt = createdAt;
    }

    public void acknowledge(String operator, Instant at) {
        if (status != IncidentStatus.OPEN) {
            throw new IllegalIncidentTransitionException(id, status, IncidentStatus.ACKNOWLEDGED);
        }
        status = IncidentStatus.ACKNOWLEDGED;
        acknowledgedBy = operator;
        acknowledgedAt = at;
    }

    public void resolve(Instant at) {
        if (status == IncidentStatus.RESOLVED) {
            throw new IllegalIncidentTransitionException(id, status, IncidentStatus.RESOLVED);
        }
        status = IncidentStatus.RESOLVED;
        resolvedAt = at;
    }

    /** Raises the severity if the condition got worse while the incident is still active. */
    public boolean escalate(Severity newSeverity, double value, String newMessage) {
        if (status == IncidentStatus.RESOLVED || newSeverity.compareTo(severity) <= 0) {
            return false;
        }
        severity = newSeverity;
        triggerValue = value;
        message = newMessage;
        return true;
    }

    public boolean isActive() {
        return status != IncidentStatus.RESOLVED;
    }

    public Long getId() {
        return id;
    }

    public String getUnitId() {
        return unitId;
    }

    public MetricType getMetric() {
        return metric;
    }

    public IncidentKind getKind() {
        return kind;
    }

    public Severity getSeverity() {
        return severity;
    }

    public IncidentStatus getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }

    public double getTriggerValue() {
        return triggerValue;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getAcknowledgedAt() {
        return acknowledgedAt;
    }

    public String getAcknowledgedBy() {
        return acknowledgedBy;
    }

    public Instant getResolvedAt() {
        return resolvedAt;
    }

    public long getVersion() {
        return version;
    }
}
