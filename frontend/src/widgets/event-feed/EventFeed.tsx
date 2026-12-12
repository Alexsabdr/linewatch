import { INCIDENT_STATUS_LABEL } from '@/entities/incident/model';
import { useTelemetry } from '@/entities/telemetry/store';
import { Badge, Empty } from '@/shared/ui';
import { formatTime } from '@/shared/lib/format';
import styles from './EventFeed.module.css';

/** Incident changes as they arrive from the live stream, newest on top. */
export function EventFeed() {
  const feed = useTelemetry((s) => s.feed);
  const units = useTelemetry((s) => s.units);
  const nameOf = (id: string) => units.find((u) => u.id === id)?.name ?? id;

  if (feed.length === 0) return <Empty>Событий пока нет: линия работает штатно</Empty>;

  return (
    <ol className={styles.feed} aria-live="polite" aria-label="Лента событий">
      {feed.map((incident) => (
        <li
          key={`${incident.id}-${incident.version}`}
          className={`${styles.item} ${incident.status === 'RESOLVED' ? styles.resolved : ''}`}
        >
          <span className={styles.time}>
            {formatTime(incident.resolvedAt ?? incident.acknowledgedAt ?? incident.createdAt)}
          </span>
          <div>
            <div className={styles.unit}>{nameOf(incident.unitId)}</div>
            <div className={styles.message}>{incident.message}</div>
          </div>
          <Badge
            dot={incident.status === 'OPEN'}
            tone={incident.status === 'RESOLVED' ? 'muted' : incident.severity === 'CRITICAL' ? 'danger' : 'warning'}
          >
            {INCIDENT_STATUS_LABEL[incident.status]}
          </Badge>
        </li>
      ))}
    </ol>
  );
}
