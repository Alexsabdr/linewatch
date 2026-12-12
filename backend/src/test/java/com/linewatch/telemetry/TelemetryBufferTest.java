package com.linewatch.telemetry;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class TelemetryBufferTest {

    private static final ChannelKey OVEN_TEMP = new ChannelKey("oven-1", MetricType.TEMPERATURE);

    @Test
    void keepsOnlyTheLastWindowOfReadings() {
        TelemetryBuffer buffer = new TelemetryBuffer(3);
        for (int i = 1; i <= 5; i++) {
            buffer.add(reading(i, Instant.ofEpochSecond(i)));
        }
        assertThat(buffer.window(OVEN_TEMP)).extracting(Reading::value).containsExactly(3.0, 4.0, 5.0);
        assertThat(buffer.latest(OVEN_TEMP)).map(Reading::value).contains(5.0);
    }

    @Test
    void unknownChannelIsEmpty() {
        TelemetryBuffer buffer = new TelemetryBuffer(3);
        assertThat(buffer.window(OVEN_TEMP)).isEmpty();
        assertThat(buffer.latest(OVEN_TEMP)).isEmpty();
        assertThat(buffer.lastSeen("oven-1")).isEmpty();
    }

    @Test
    void lastSeenIsTheNewestReadingOfAnyChannelOfTheUnit() {
        TelemetryBuffer buffer = new TelemetryBuffer(3);
        buffer.add(reading(850, Instant.ofEpochSecond(10)));
        buffer.add(new Reading("oven-1", MetricType.PRESSURE, 1.2, Instant.ofEpochSecond(20)));
        buffer.add(new Reading("press-1", MetricType.PRESSURE, 180, Instant.ofEpochSecond(30)));
        assertThat(buffer.lastSeen("oven-1")).contains(Instant.ofEpochSecond(20));
    }

    @Test
    void rejectsNonPositiveWindow() {
        assertThatThrownBy(() -> new TelemetryBuffer(0)).isInstanceOf(IllegalArgumentException.class);
    }

    private static Reading reading(double value, Instant at) {
        return new Reading("oven-1", MetricType.TEMPERATURE, value, at);
    }
}
