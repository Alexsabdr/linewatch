package com.linewatch.simulator;

import java.time.Duration;
import java.time.Instant;
import java.util.random.RandomGenerator;

/**
 * Signal of one simulated channel: nominal value with gaussian noise, a slow sine wave like a real
 * process, and occasional faults where the value drifts away from nominal and then comes back.
 */
class SignalModel {

    private final double nominal;
    private final double noise;
    private final double driftTarget;
    private final RandomGenerator random;
    private Instant faultStartedAt;
    private Duration faultDuration = Duration.ZERO;

    SignalModel(double nominal, double noise, double driftTarget, RandomGenerator random) {
        this.nominal = nominal;
        this.noise = noise;
        this.driftTarget = driftTarget;
        this.random = random;
    }

    void startFault(Instant now, Duration duration) {
        faultStartedAt = now;
        faultDuration = duration;
    }

    boolean inFault(Instant now) {
        return faultStartedAt != null && now.isBefore(faultStartedAt.plus(faultDuration));
    }

    double next(Instant now) {
        double wave = Math.sin(now.toEpochMilli() / 20_000.0) * nominal * noise;
        double value = nominal + wave + random.nextGaussian() * nominal * noise;
        if (inFault(now)) {
            // Triangle profile: drift towards the target for the first half, back for the second.
            double progress = (double) Duration.between(faultStartedAt, now).toMillis() / faultDuration.toMillis();
            double intensity = 1 - Math.abs(2 * progress - 1);
            value += (driftTarget - nominal) * intensity;
        }
        return value;
    }
}
