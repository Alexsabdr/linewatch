package com.linewatch.telemetry;

import com.linewatch.incident.Severity;
import com.linewatch.unit.MetricChannel;
import java.util.Locale;
import java.util.Optional;
import org.springframework.stereotype.Component;

/** Compares a value against the alarm limits of its channel. Critical limits are checked first. */
@Component
public class ThresholdEvaluator {

    public Optional<Violation> evaluate(MetricChannel channel, double value) {
        if (above(value, channel.getCritHigh())) {
            return Optional.of(new Violation(Severity.CRITICAL, Direction.HIGH, channel.getCritHigh()));
        }
        if (below(value, channel.getCritLow())) {
            return Optional.of(new Violation(Severity.CRITICAL, Direction.LOW, channel.getCritLow()));
        }
        if (above(value, channel.getWarnHigh())) {
            return Optional.of(new Violation(Severity.WARNING, Direction.HIGH, channel.getWarnHigh()));
        }
        if (below(value, channel.getWarnLow())) {
            return Optional.of(new Violation(Severity.WARNING, Direction.LOW, channel.getWarnLow()));
        }
        return Optional.empty();
    }

    private static boolean above(double value, Double limit) {
        return limit != null && value > limit;
    }

    private static boolean below(double value, Double limit) {
        return limit != null && value < limit;
    }

    public enum Direction { HIGH, LOW }

    public record Violation(Severity severity, Direction direction, double limit) {

        private static final Locale RU = Locale.forLanguageTag("ru");

        public String describe(MetricType metric, double value) {
            String sign = direction == Direction.HIGH ? "выше" : "ниже";
            return String.format(RU, "%s %.1f %s %s порога %.1f", label(metric), value, metric.unit(), sign, limit);
        }

        private static String label(MetricType metric) {
            return switch (metric) {
                case TEMPERATURE -> "Температура";
                case VIBRATION -> "Вибрация";
                case PRESSURE -> "Давление";
                case SPEED -> "Скорость";
            };
        }
    }
}
