import { useQuery } from '@tanstack/react-query';
import type { CSSProperties } from 'react';
import { useTelemetry } from '@/entities/telemetry/store';
import { backend } from '@/shared/api';
import { ErrorState, Loading } from '@/shared/ui';
import styles from './IncidentHeatmap.module.css';

/**
 * Incidents per unit per hour over the last day. A row that lights up shows which unit is the
 * problem, a column shows when the line had a bad hour: two questions a shift report starts with.
 */
export function IncidentHeatmap() {
  const units = useTelemetry((s) => s.units);
  const stats = useQuery({
    queryKey: ['incident-stats'],
    queryFn: () => backend().getStats(),
    refetchInterval: 30_000,
  });

  if (stats.isPending) return <Loading />;
  if (stats.isError) return <ErrorState error={stats.error} />;

  const hourly = stats.data.lastDayHourly;
  // Levels are relative to the busiest and the quietest hour, so differences stand out even
  // when every unit has some incidents every hour.
  const counts = Object.values(hourly).flat();
  const max = Math.max(1, ...counts);
  const min = counts.length ? Math.min(...counts) : 0;
  const level = (count: number) => (count === 0 ? 0 : 0.12 + (0.88 * (count - min)) / (max - min || 1));
  const nowHour = new Date().getHours();
  const hourLabel = (bucket: number) => (nowHour - 23 + bucket + 24) % 24;

  return (
    <div className={styles.grid} role="table" aria-label="Инциденты по часам за сутки">
      {units.map((unit) => (
        <div key={unit.id} role="row" style={{ display: 'contents' }}>
          <span className={styles.name} role="rowheader">
            {unit.name}
          </span>
          {(hourly[unit.id] ?? Array<number>(24).fill(0)).map((count, bucket) => (
            <span
              key={bucket}
              role="cell"
              className={styles.cell}
              style={{ '--level': level(count) } as CSSProperties}
              title={`${unit.name}, ${hourLabel(bucket)}:00 — инцидентов: ${count}`}
            />
          ))}
        </div>
      ))}
      <span />
      {Array.from({ length: 24 }, (_, bucket) => (
        <span key={bucket} className={styles.hours}>
          {bucket % 3 === 0 ? hourLabel(bucket) : ''}
        </span>
      ))}
    </div>
  );
}
