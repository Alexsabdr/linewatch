import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { findCachedIncident, patchIncident, restoreIncidents, snapshotIncidents } from '@/entities/incident/cache';
import { useToasts } from '@/features/toasts/toasts';
import { ApiError, backend } from '@/shared/api';
import type { Incident } from '@/shared/api/schemas';

const UNDO_WINDOW_MS = 4000;
export const OPERATOR = 'Оператор смены';

/**
 * Optimistic incident actions. The journal changes instantly; on a server error the exact previous
 * state is restored. Closing waits a few seconds before reaching the server, so it can be undone.
 */
export function useIncidentActions() {
  const client = useQueryClient();
  const show = useToasts((s) => s.show);
  const pendingResolves = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const run = useCallback(
    async (id: number, optimistic: (i: Incident) => Incident, call: () => Promise<Incident>) => {
      const current = findCachedIncident(client, id);
      if (!current) return;
      const snapshot = snapshotIncidents(client);
      patchIncident(client, { ...optimistic(current), version: current.version });
      try {
        patchIncident(client, await call());
      } catch (error) {
        restoreIncidents(client, snapshot);
        const conflict = error instanceof ApiError && error.isConflict;
        show({
          tone: 'error',
          text: conflict ? 'Инцидент уже изменён другим оператором' : `Ошибка: ${String((error as Error).message)}`,
        });
        if (conflict) void client.invalidateQueries({ queryKey: ['incidents'] });
      }
    },
    [client, show],
  );

  const acknowledge = useCallback(
    (id: number) =>
      run(
        id,
        (i) => ({ ...i, status: 'ACKNOWLEDGED', acknowledgedBy: OPERATOR, acknowledgedAt: new Date().toISOString() }),
        () => backend().acknowledge(id, OPERATOR),
      ),
    [run],
  );

  const resolve = useCallback(
    (id: number) => {
      const current = findCachedIncident(client, id);
      if (!current || pendingResolves.current.has(id)) return;
      const snapshot = snapshotIncidents(client);
      patchIncident(client, { ...current, status: 'RESOLVED', resolvedAt: new Date().toISOString() });
      const timer = setTimeout(() => {
        pendingResolves.current.delete(id);
        void run(
          id,
          (i) => i,
          () => backend().resolve(id),
        );
      }, UNDO_WINDOW_MS);
      pendingResolves.current.set(id, timer);
      show(
        {
          tone: 'info',
          text: `Инцидент #${id} закрыт`,
          action: {
            label: 'Отменить',
            run: () => {
              clearTimeout(timer);
              pendingResolves.current.delete(id);
              restoreIncidents(client, snapshot);
            },
          },
        },
        UNDO_WINDOW_MS,
      );
    },
    [client, run, show],
  );

  return { acknowledge, resolve };
}
