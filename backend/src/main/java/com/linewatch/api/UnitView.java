package com.linewatch.api;

import com.linewatch.telemetry.MetricType;
import com.linewatch.unit.MetricChannel;
import com.linewatch.unit.ProductionUnit;
import com.linewatch.unit.UnitType;
import java.util.Comparator;
import java.util.List;

public record UnitView(String id, String name, UnitType type, int position, List<ChannelView> channels) {

    public record ChannelView(MetricType metric, String unit, double nominal,
                              Double warnLow, Double warnHigh, Double critLow, Double critHigh) {

        static ChannelView of(MetricChannel c) {
            return new ChannelView(c.getMetric(), c.getMetric().unit(), c.getNominal(),
                    c.getWarnLow(), c.getWarnHigh(), c.getCritLow(), c.getCritHigh());
        }
    }

    public static UnitView of(ProductionUnit unit, List<MetricChannel> channels) {
        List<ChannelView> views = channels.stream()
                .sorted(Comparator.comparing(MetricChannel::getMetric))
                .map(ChannelView::of)
                .toList();
        return new UnitView(unit.getId(), unit.getName(), unit.getType(), unit.getPosition(), views);
    }
}
