package com.linewatch.api;

import com.linewatch.telemetry.ChannelKey;
import com.linewatch.telemetry.MetricType;
import com.linewatch.telemetry.Reading;
import com.linewatch.telemetry.ReadingHistoryRepository;
import com.linewatch.telemetry.TelemetryBuffer;
import com.linewatch.telemetry.TelemetryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequestMapping("/api")
public class ReadingController {

    private static final int HISTORY_LIMIT = 10_000;

    private final TelemetryService telemetry;
    private final TelemetryBuffer buffer;
    private final ReadingHistoryRepository history;
    private final Clock clock;

    public ReadingController(TelemetryService telemetry, TelemetryBuffer buffer,
                             ReadingHistoryRepository history, Clock clock) {
        this.telemetry = telemetry;
        this.buffer = buffer;
        this.history = history;
        this.clock = clock;
    }

    /** Batch ingest for a gateway that collects values from the controllers. */
    @PostMapping("/readings")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void ingest(@RequestBody @NotEmpty @Size(max = 1000) List<@Valid ReadingInput> readings) {
        Instant now = clock.instant();
        readings.forEach(r -> telemetry.ingest(
                new Reading(r.unitId(), r.metric(), r.value(), r.recordedAt() != null ? r.recordedAt() : now)));
    }

    /** Recent readings from memory: what the live chart shows when it is opened. */
    @GetMapping("/units/{unitId}/channels/{metric}/recent")
    public List<Point> recent(@PathVariable String unitId, @PathVariable MetricType metric) {
        return buffer.window(new ChannelKey(unitId, metric)).stream().map(Point::of).toList();
    }

    /** History from the database; by default the last hour. */
    @GetMapping("/units/{unitId}/channels/{metric}/history")
    public List<Point> history(@PathVariable String unitId, @PathVariable MetricType metric,
                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to) {
        Instant end = to != null ? to : clock.instant();
        Instant start = from != null ? from : end.minus(Duration.ofHours(1));
        return history.find(new ChannelKey(unitId, metric), start, end, HISTORY_LIMIT).stream()
                .map(Point::of).toList();
    }

    public record ReadingInput(@NotBlank String unitId, @NotNull MetricType metric, double value, Instant recordedAt) {
    }

    public record Point(Instant t, double v) {

        static Point of(Reading r) {
            return new Point(r.recordedAt(), r.value());
        }
    }
}
