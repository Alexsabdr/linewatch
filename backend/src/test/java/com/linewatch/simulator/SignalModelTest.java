package com.linewatch.simulator;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.SplittableRandom;
import org.junit.jupiter.api.Test;

class SignalModelTest {

    private static final Instant T0 = Instant.parse("2026-12-01T10:00:00Z");

    @Test
    void staysCloseToNominalWithoutFault() {
        SignalModel model = new SignalModel(100, 0.02, 200, new SplittableRandom(1));
        for (int i = 0; i < 1000; i++) {
            assertThat(model.next(T0.plusMillis(i * 250L))).isBetween(85.0, 115.0);
        }
    }

    @Test
    void faultPeaksInTheMiddleAndEnds() {
        SignalModel model = new SignalModel(100, 0.0, 200, new SplittableRandom(1));
        model.startFault(T0, Duration.ofSeconds(20));

        assertThat(model.next(T0.plusSeconds(10))).isCloseTo(200, org.assertj.core.data.Offset.offset(1.0));
        assertThat(model.inFault(T0.plusSeconds(19))).isTrue();
        assertThat(model.inFault(T0.plusSeconds(20))).isFalse();
    }
}
