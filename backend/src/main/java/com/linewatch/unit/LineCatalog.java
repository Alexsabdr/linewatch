package com.linewatch.unit;

import com.linewatch.telemetry.ChannelKey;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/**
 * The line configuration changes rarely, while every reading needs its channel limits, so units and
 * channels are loaded once and served from memory. {@link #reload()} re-reads them after a change.
 */
@Component
public class LineCatalog {

    private final ProductionUnitRepository units;
    private final MetricChannelRepository channels;

    private volatile List<ProductionUnit> orderedUnits = List.of();
    private volatile Map<ChannelKey, MetricChannel> channelsByKey = Map.of();

    public LineCatalog(ProductionUnitRepository units, MetricChannelRepository channels) {
        this.units = units;
        this.channels = channels;
        reload();
    }

    public final void reload() {
        orderedUnits = List.copyOf(units.findAllByOrderByPositionAsc());
        channelsByKey = channels.findAll().stream()
                .collect(Collectors.toUnmodifiableMap(
                        c -> new ChannelKey(c.getUnitId(), c.getMetric()), Function.identity()));
    }

    public List<ProductionUnit> units() {
        return orderedUnits;
    }

    public Optional<ProductionUnit> unit(String id) {
        return orderedUnits.stream().filter(u -> u.getId().equals(id)).findFirst();
    }

    public Optional<MetricChannel> channel(ChannelKey key) {
        return Optional.ofNullable(channelsByKey.get(key));
    }

    public List<MetricChannel> channels() {
        return List.copyOf(channelsByKey.values());
    }

    public List<MetricChannel> channelsOf(String unitId) {
        return channelsByKey.values().stream().filter(c -> c.getUnitId().equals(unitId)).toList();
    }
}
