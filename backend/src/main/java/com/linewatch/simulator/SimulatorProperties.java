package com.linewatch.simulator;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * @param enabled           generate readings for the demo line
 * @param noise             relative noise around the nominal value (0.02 = ±2%)
 * @param faultProbability  chance per tick that a healthy channel starts drifting
 * @param faultDuration     how long a drift lasts before the channel recovers
 */
@ConfigurationProperties(prefix = "linewatch.simulator")
public record SimulatorProperties(
        @DefaultValue("true") boolean enabled,
        @DefaultValue("0.02") double noise,
        @DefaultValue("0.0015") double faultProbability,
        @DefaultValue("25s") Duration faultDuration) {
}
