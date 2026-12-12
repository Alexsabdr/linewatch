package com.linewatch.telemetry;

import static org.assertj.core.api.Assertions.assertThat;

import com.linewatch.incident.Severity;
import com.linewatch.telemetry.ThresholdEvaluator.Direction;
import com.linewatch.unit.MetricChannel;
import org.junit.jupiter.api.Test;

class ThresholdEvaluatorTest {

    private final ThresholdEvaluator evaluator = new ThresholdEvaluator();
    private final MetricChannel pressure =
            new MetricChannel("press-1", MetricType.PRESSURE, 180, 150.0, 210.0, 130.0, 230.0);
    private final MetricChannel vibration =
            new MetricChannel("press-1", MetricType.VIBRATION, 3.5, null, 7.0, null, 11.0);

    @Test
    void valueInRangeHasNoViolation() {
        assertThat(evaluator.evaluate(pressure, 180)).isEmpty();
        assertThat(evaluator.evaluate(pressure, 210)).as("limit itself is allowed").isEmpty();
    }

    @Test
    void criticalLimitWinsOverWarning() {
        var violation = evaluator.evaluate(pressure, 240).orElseThrow();
        assertThat(violation.severity()).isEqualTo(Severity.CRITICAL);
        assertThat(violation.direction()).isEqualTo(Direction.HIGH);
        assertThat(violation.limit()).isEqualTo(230.0);
    }

    @Test
    void lowLimitsAreChecked() {
        assertThat(evaluator.evaluate(pressure, 140).orElseThrow().severity()).isEqualTo(Severity.WARNING);
        assertThat(evaluator.evaluate(pressure, 120).orElseThrow().severity()).isEqualTo(Severity.CRITICAL);
    }

    @Test
    void missingLimitsAreIgnored() {
        assertThat(evaluator.evaluate(vibration, 0)).isEmpty();
        assertThat(evaluator.evaluate(vibration, 8).orElseThrow().severity()).isEqualTo(Severity.WARNING);
    }

    @Test
    void describesViolationForOperator() {
        var violation = evaluator.evaluate(pressure, 215.25).orElseThrow();
        assertThat(violation.describe(MetricType.PRESSURE, 215.25))
                .isEqualTo("Давление 215,3 бар выше порога 210,0".replace(',', decimalSeparator()));
    }

    private static char decimalSeparator() {
        return new java.text.DecimalFormatSymbols().getDecimalSeparator();
    }
}
