package com.linewatch.simulator;

import com.linewatch.telemetry.ChannelKey;
import com.linewatch.telemetry.Reading;
import com.linewatch.telemetry.TelemetryService;
import com.linewatch.unit.LineCatalog;
import com.linewatch.unit.MetricChannel;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.random.RandomGenerator;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Plays the role of the PLCs on a real line: produces readings for every channel four times a second. */
@Component
@EnableConfigurationProperties(SimulatorProperties.class)
@ConditionalOnProperty(prefix = "linewatch.simulator", name = "enabled", havingValue = "true", matchIfMissing = true)
public class LineSimulator {

    private final LineCatalog catalog;
    private final TelemetryService telemetry;
    private final SimulatorProperties properties;
    private final Clock clock;
    private final RandomGenerator random = RandomGenerator.getDefault();
    private final Map<ChannelKey, SignalModel> models = new ConcurrentHashMap<>();

    public LineSimulator(LineCatalog catalog, TelemetryService telemetry, SimulatorProperties properties, Clock clock) {
        this.catalog = catalog;
        this.telemetry = telemetry;
        this.properties = properties;
        this.clock = clock;
    }

    @Scheduled(fixedRateString = "${linewatch.simulator.tick:250ms}")
    public void tick() {
        Instant now = clock.instant();
        for (MetricChannel channel : catalog.channels()) {
            ChannelKey key = new ChannelKey(channel.getUnitId(), channel.getMetric());
            SignalModel model = models.computeIfAbsent(key, k -> createModel(channel));
            if (!model.inFault(now) && random.nextDouble() < properties.faultProbability()) {
                model.startFault(now, properties.faultDuration());
            }
            telemetry.ingest(new Reading(key.unitId(), key.metric(), round(model.next(now)), now));
        }
    }

    private SignalModel createModel(MetricChannel channel) {
        // A fault pushes the value slightly past the critical limit, so both warning and critical show up.
        double target = Objects.requireNonNullElse(channel.getCritHigh(),
                Objects.requireNonNullElse(channel.getWarnHigh(), channel.getNominal() * 1.5)) * 1.03;
        return new SignalModel(channel.getNominal(), properties.noise(), target, random);
    }

    private static double round(double value) {
        return Math.round(value * 100) / 100.0;
    }
}
