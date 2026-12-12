import { useEffect } from 'react';
import { channelId, selectUnitState, useTelemetry } from '@/entities/telemetry/store';
import { evaluate, METRIC_LABEL } from '@/entities/telemetry/thresholds';
import { STATUS_LABEL, STATUS_TONE, UNIT_TYPE_LABEL } from '@/entities/unit/model';
import { backend } from '@/shared/api';
import type { Channel } from '@/shared/api/schemas';
import { Badge } from '@/shared/ui';
import { Gauge } from '@/shared/ui/gauge/Gauge';
import { LiveChart } from '@/widgets/live-chart/LiveChart';
import styles from './UnitPanel.module.css';

/** Scale of a dial: from well below the lowest limit to a bit above the highest one. */
function scaleOf(channel: Channel): [number, number] {
  const high = channel.critHigh ?? channel.warnHigh ?? channel.nominal * 1.5;
  const low = channel.critLow ?? 0;
  const pad = (high - low) * 0.12;
  return [Math.max(0, low - pad), high + pad];
}

export function UnitPanel({ unitId, theme, compact }: { unitId: string; theme: string; compact?: boolean }) {
  const unit = useTelemetry((s) => s.units.find((u) => u.id === unitId));
  const state = useTelemetry(selectUnitState(unitId));
  const seedHistory = useTelemetry((s) => s.seedHistory);

  // Charts start with the server's recent window instead of an empty line.
  useEffect(() => {
    if (!unit) return;
    for (const channel of unit.channels) {
      const id = channelId(unit.id, channel.metric);
      if ((useTelemetry.getState().history[id]?.length ?? 0) < 20) {
        void backend()
          .getRecent(unit.id, channel.metric)
          .then((points) => seedHistory(id, points));
      }
    }
  }, [unit, seedHistory]);

  if (!unit) return null;
  const status = state?.status ?? 'OFFLINE';

  return (
    <div>
      <div className={styles.head}>
        <h2 className={styles.title}>{unit.name}</h2>
        <span className={styles.type}>{UNIT_TYPE_LABEL[unit.type]}</span>
        <Badge tone={STATUS_TONE[status]} dot={status === 'CRITICAL'}>
          {STATUS_LABEL[status]}
        </Badge>
      </div>
      <div className={styles.gauges}>
        {unit.channels.map((channel) => {
          const value = state?.values[channel.metric];
          const violation = value === undefined ? null : evaluate(channel, value);
          const [min, max] = scaleOf(channel);
          return (
            <Gauge
              key={channel.metric}
              label={METRIC_LABEL[channel.metric]}
              unit={channel.unit}
              value={value}
              min={min}
              max={max}
              warn={[channel.warnLow, channel.warnHigh]}
              crit={[channel.critLow, channel.critHigh]}
              digits={channel.nominal < 10 ? 2 : 1}
              state={violation?.severity === 'CRITICAL' ? 'alarm' : violation ? 'caution' : 'normal'}
            />
          );
        })}
      </div>
      <div className={styles.charts}>
        {unit.channels.slice(0, compact ? 1 : undefined).map((channel) => (
          <div key={channel.metric}>
            <h3 className={styles.chartTitle}>
              {METRIC_LABEL[channel.metric]}, {channel.unit}
            </h3>
            <LiveChart unitId={unit.id} channel={channel} theme={theme} height={compact ? 180 : 220} />
          </div>
        ))}
      </div>
    </div>
  );
}
