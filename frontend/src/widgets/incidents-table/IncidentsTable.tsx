import { useQueryClient } from '@tanstack/react-query';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { INCIDENT_KIND_LABEL, INCIDENT_STATUS_LABEL, SEVERITY_LABEL } from '@/entities/incident/model';
import { useTelemetry } from '@/entities/telemetry/store';
import { METRIC_LABEL } from '@/entities/telemetry/thresholds';
import { useIncidentActions } from '@/features/incident-actions/useIncidentActions';
import type { IncidentFilter } from '@/shared/api';
import type { Incident } from '@/shared/api/schemas';
import { formatDateTime, formatNumber } from '@/shared/lib/format';
import { Badge, Button, Empty, ErrorState, Loading } from '@/shared/ui';
import styles from './IncidentsTable.module.css';
import { useIncidentPages } from './useIncidentPages';

const ROW_HEIGHT = 45;

/**
 * The incident journal. Tens of thousands of rows stay smooth because only the visible ones are in
 * the DOM; pages are fetched while scrolling. Fully usable from the keyboard.
 */
export function IncidentsTable({ filter }: { filter: IncidentFilter }) {
  const query = useIncidentPages(filter);
  const rows = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  const total = query.data?.pages[0]?.total ?? 0;
  const units = useTelemetry((s) => s.units);
  const nameOf = (id: string) => units.find((u) => u.id === id)?.name ?? id;
  const { acknowledge, resolve } = useIncidentActions();
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState<number | null>(null);
  const viewport = useRef<HTMLDivElement>(null);

  // TanStack Virtual returns fresh functions on every render by design; the component re-renders on scroll anyway.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => viewport.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
  });
  const items = virtualizer.getVirtualItems();
  const lastIndex = items.at(-1)?.index ?? 0;

  useEffect(() => {
    if (lastIndex >= rows.length - 50 && query.hasNextPage && !query.isFetchingNextPage) {
      void query.fetchNextPage();
    }
  }, [lastIndex, rows.length, query]);

  const fresh = useFreshCount(filter, query.dataUpdatedAt);
  const client = useQueryClient();

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const move = (to: number) => {
      e.preventDefault();
      const index = Math.max(0, Math.min(rows.length - 1, to));
      setActive(index);
      virtualizer.scrollToIndex(index, { align: 'auto' });
    };
    const incident = rows[active];
    switch (e.key) {
      case 'ArrowDown':
        return move(active + 1);
      case 'ArrowUp':
        return move(active - 1);
      case 'PageDown':
        return move(active + 15);
      case 'PageUp':
        return move(active - 15);
      case 'Home':
        return move(0);
      case 'End':
        return move(rows.length - 1);
      case 'Enter':
        e.preventDefault();
        return setExpanded((x) => (x === incident?.id ? null : (incident?.id ?? null)));
      case 'a':
      case 'ф':
        if (incident?.status === 'OPEN') void acknowledge(incident.id);
        return;
      case 'r':
      case 'к':
        if (incident && incident.status !== 'RESOLVED') resolve(incident.id);
        return;
    }
  };

  if (query.isPending) return <Loading label="Загрузка журнала…" />;
  if (query.isError)
    return <ErrorState error={query.error} action={<Button onClick={() => query.refetch()}>Повторить</Button>} />;

  return (
    <div className={styles.wrap}>
      <div className={styles.meta}>
        <span>
          Найдено: <b>{formatNumber(total, 0)}</b>
          {rows.length < total && ` · загружено ${formatNumber(rows.length, 0)}`}
        </span>
        {query.isFetchingNextPage && <span>подгрузка…</span>}
        {fresh > 0 && (
          <Button
            className={styles.fresh}
            size="small"
            variant="primary"
            onClick={() => {
              void client.resetQueries({ queryKey: ['incidents', filter] });
              setActive(0);
              viewport.current?.scrollTo({ top: 0 });
            }}
          >
            Новых: {fresh} — показать
          </Button>
        )}
      </div>
      <div
        ref={viewport}
        className={styles.viewport}
        tabIndex={0}
        role="grid"
        aria-rowcount={total}
        aria-label="Журнал инцидентов"
        onKeyDown={onKeyDown}
      >
        <div className={styles.columns} role="row">
          <span role="columnheader">Время</span>
          <span role="columnheader">Узел</span>
          <span role="columnheader" className={styles.hideNarrow}>
            Канал
          </span>
          <span role="columnheader" className={styles.hideNarrow}>
            Сообщение
          </span>
          <span role="columnheader">Важность</span>
          <span role="columnheader" className={styles.hideNarrow}>
            Статус
          </span>
          <span role="columnheader" className={styles.hideNarrow} />
        </div>
        {rows.length === 0 ? (
          <Empty>По выбранным фильтрам инцидентов нет</Empty>
        ) : (
          <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
            {items.map((item) => {
              const incident = rows[item.index];
              return (
                <Row
                  key={incident.id}
                  incident={incident}
                  unitName={nameOf(incident.unitId)}
                  index={item.index}
                  top={item.start}
                  active={item.index === active}
                  expanded={expanded === incident.id}
                  measure={virtualizer.measureElement}
                  onFocusRow={() => setActive(item.index)}
                  onAcknowledge={() => void acknowledge(incident.id)}
                  onResolve={() => resolve(incident.id)}
                  onToggle={() => setExpanded((x) => (x === incident.id ? null : incident.id))}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface RowProps {
  incident: Incident;
  unitName: string;
  index: number;
  top: number;
  active: boolean;
  expanded: boolean;
  measure: (el: Element | null) => void;
  onFocusRow: () => void;
  onAcknowledge: () => void;
  onResolve: () => void;
  onToggle: () => void;
}

function Row({
  incident,
  unitName,
  index,
  top,
  active,
  expanded,
  measure,
  onFocusRow,
  onAcknowledge,
  onResolve,
  onToggle,
}: RowProps) {
  const resolved = incident.status === 'RESOLVED';
  return (
    <div
      ref={measure}
      data-index={index}
      role="row"
      aria-rowindex={index + 1}
      aria-selected={active}
      className={`${styles.row} ${active ? styles.active : ''} ${resolved ? styles.resolved : ''}`}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, transform: `translateY(${top}px)` }}
      onClick={onFocusRow}
      onDoubleClick={onToggle}
    >
      <span className={styles.time}>{formatDateTime(incident.createdAt)}</span>
      <span>{unitName}</span>
      <span className={styles.hideNarrow}>{METRIC_LABEL[incident.metric]}</span>
      <span className={`${styles.message} ${styles.hideNarrow}`} title={incident.message}>
        {incident.message}
      </span>
      <span>
        <Badge
          tone={resolved ? 'muted' : incident.severity === 'CRITICAL' ? 'danger' : 'warning'}
          dot={incident.status === 'OPEN'}
        >
          {SEVERITY_LABEL[incident.severity]}
        </Badge>
      </span>
      <span className={styles.hideNarrow}>{INCIDENT_STATUS_LABEL[incident.status]}</span>
      <span className={`${styles.actions} ${styles.hideNarrow}`}>
        {incident.status === 'OPEN' && (
          <Button size="small" onClick={onAcknowledge}>
            Квитировать
          </Button>
        )}
        {!resolved && (
          <Button size="small" variant="ghost" onClick={onResolve}>
            Закрыть
          </Button>
        )}
      </span>
      {expanded && (
        <div className={styles.details}>
          <span>
            Источник: <b>{INCIDENT_KIND_LABEL[incident.kind]}</b>
          </span>
          <span>
            Значение: <b>{formatNumber(incident.triggerValue, 2)}</b>
          </span>
          <span>
            Квитировал: <b>{incident.acknowledgedBy ?? '—'}</b>
            {incident.acknowledgedAt && ` в ${formatDateTime(incident.acknowledgedAt)}`}
          </span>
          <span>
            Закрыт: <b>{incident.resolvedAt ? formatDateTime(incident.resolvedAt) : '—'}</b>
          </span>
          <span>
            № <b>{incident.id}</b> · версия {incident.version}
          </span>
        </div>
      )}
    </div>
  );
}

/** How many incidents opened after the journal was loaded match the current filter. */
function useFreshCount(filter: IncidentFilter, loadedAt: number): number {
  const feed = useTelemetry((s) => s.feed);
  return feed.filter(
    (i) =>
      i.version === 0 &&
      new Date(i.createdAt).getTime() > loadedAt &&
      (!filter.unitId || i.unitId === filter.unitId) &&
      (!filter.statuses?.length || filter.statuses.includes(i.status)) &&
      (!filter.severities?.length || filter.severities.includes(i.severity)),
  ).length;
}
