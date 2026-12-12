package com.linewatch.telemetry;

/** Physical quantity measured by a sensor, with its display unit. */
public enum MetricType {
    TEMPERATURE("°C"),
    VIBRATION("мм/с"),
    PRESSURE("бар"),
    SPEED("шт/мин");

    private final String unit;

    MetricType(String unit) {
        this.unit = unit;
    }

    public String unit() {
        return unit;
    }
}
