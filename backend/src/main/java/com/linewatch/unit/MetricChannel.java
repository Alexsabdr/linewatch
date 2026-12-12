package com.linewatch.unit;

import com.linewatch.telemetry.MetricType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * A sensor channel of a unit: what is measured, the nominal value and the alarm limits.
 * Limits are optional: a channel may only have an upper limit (vibration) or both (pressure).
 */
@Entity
@Table(name = "metric_channels")
public class MetricChannel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "unit_id", nullable = false)
    private String unitId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MetricType metric;

    @Column(nullable = false)
    private double nominal;

    @Column(name = "warn_low")
    private Double warnLow;

    @Column(name = "warn_high")
    private Double warnHigh;

    @Column(name = "crit_low")
    private Double critLow;

    @Column(name = "crit_high")
    private Double critHigh;

    protected MetricChannel() {
    }

    public MetricChannel(String unitId, MetricType metric, double nominal,
                         Double warnLow, Double warnHigh, Double critLow, Double critHigh) {
        this.unitId = unitId;
        this.metric = metric;
        this.nominal = nominal;
        this.warnLow = warnLow;
        this.warnHigh = warnHigh;
        this.critLow = critLow;
        this.critHigh = critHigh;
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

    public double getNominal() {
        return nominal;
    }

    public Double getWarnLow() {
        return warnLow;
    }

    public Double getWarnHigh() {
        return warnHigh;
    }

    public Double getCritLow() {
        return critLow;
    }

    public Double getCritHigh() {
        return critHigh;
    }
}
