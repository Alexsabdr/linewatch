import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { IncidentFilter } from '@/shared/api';
import {
  incidentKindSchema,
  incidentStatusSchema,
  metricTypeSchema,
  severitySchema,
  type IncidentStatus,
  type Severity,
} from '@/shared/api/schemas';

const DEFAULT_STATUSES: IncidentStatus[] = [];

/**
 * Filters live in the URL: a filtered journal can be bookmarked or sent to a colleague, and the
 * back button works as expected. Invalid values from a hand-edited URL are ignored.
 */
export function useIncidentFilter() {
  const [params, setParams] = useSearchParams();

  const filter = useMemo<IncidentFilter>(() => {
    const list = <T,>(key: string, parse: (v: string) => T | undefined) =>
      params.getAll(key).map(parse).filter((v): v is T => v !== undefined);
    return {
      statuses: list('status', (v) => incidentStatusSchema.safeParse(v).data) ?? DEFAULT_STATUSES,
      severities: list<Severity>('severity', (v) => severitySchema.safeParse(v).data),
      unitId: params.get('unit') ?? undefined,
      metric: metricTypeSchema.safeParse(params.get('metric')).data,
      kind: incidentKindSchema.safeParse(params.get('kind')).data,
      q: params.get('q') ?? undefined,
    };
  }, [params]);

  const update = useCallback(
    (patch: Partial<IncidentFilter>) => {
      const next = { ...filter, ...patch };
      const search = new URLSearchParams();
      next.statuses?.forEach((s) => search.append('status', s));
      next.severities?.forEach((s) => search.append('severity', s));
      if (next.unitId) search.set('unit', next.unitId);
      if (next.metric) search.set('metric', next.metric);
      if (next.kind) search.set('kind', next.kind);
      if (next.q) search.set('q', next.q);
      setParams(search, { replace: true });
    },
    [filter, setParams],
  );

  const reset = useCallback(() => setParams(new URLSearchParams(), { replace: true }), [setParams]);

  return { filter, update, reset };
}
