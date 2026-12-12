import { useEffect, useState } from 'react';
import { INCIDENT_STATUS_LABEL, SEVERITY_LABEL } from '@/entities/incident/model';
import { useTelemetry } from '@/entities/telemetry/store';
import type { IncidentStatus, Severity } from '@/shared/api/schemas';
import { Button } from '@/shared/ui';
import styles from './FilterBar.module.css';
import { useDebounced } from './useDebounced';
import { useIncidentFilter } from './useIncidentFilter';

const STATUSES: IncidentStatus[] = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'];
const SEVERITIES: Severity[] = ['CRITICAL', 'WARNING'];

function toggle<T>(list: readonly T[] | undefined, value: T): T[] {
  const current = list ?? [];
  return current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
}

export function FilterBar() {
  const { filter, update, reset } = useIncidentFilter();
  const units = useTelemetry((s) => s.units);
  const [query, setQuery] = useState(filter.q ?? '');
  const debounced = useDebounced(query, 300);

  useEffect(() => {
    if ((filter.q ?? '') !== debounced) update({ q: debounced || undefined });
    // Only the debounced text should trigger a URL update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <div className={styles.bar} role="search">
      <div className={styles.group} role="group" aria-label="Статус">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            className={styles.chip}
            aria-pressed={filter.statuses?.includes(s) ?? false}
            onClick={() => update({ statuses: toggle(filter.statuses, s) })}
          >
            {INCIDENT_STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      <div className={styles.group} role="group" aria-label="Важность">
        {SEVERITIES.map((s) => (
          <button
            key={s}
            type="button"
            className={styles.chip}
            aria-pressed={filter.severities?.includes(s) ?? false}
            onClick={() => update({ severities: toggle(filter.severities, s) })}
          >
            {SEVERITY_LABEL[s]}
          </button>
        ))}
      </div>
      <select
        className={styles.select}
        value={filter.unitId ?? ''}
        onChange={(e) => update({ unitId: e.target.value || undefined })}
        aria-label="Узел"
      >
        <option value="">Все узлы</option>
        {units.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>
      <input
        className={styles.search}
        type="search"
        placeholder="Поиск по сообщению…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Поиск по сообщению"
      />
      <Button
        variant="ghost"
        size="small"
        onClick={() => {
          setQuery('');
          reset();
        }}
      >
        Сбросить
      </Button>
      <span className={styles.kbd}>
        <kbd>↑</kbd> <kbd>↓</kbd> выбор · <kbd>A</kbd> квитировать · <kbd>R</kbd> закрыть · <kbd>Enter</kbd> подробнее
      </span>
    </div>
  );
}
