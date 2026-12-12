import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type { Incident, IncidentPage } from '@/shared/api/schemas';

export const INCIDENTS_KEY = ['incidents'] as const;

type Pages = InfiniteData<IncidentPage, number>;

/**
 * Replaces an incident in every cached journal page. Older versions never overwrite newer ones: a
 * late HTTP response must not undo a change that already came through the live stream.
 */
export function patchIncident(client: QueryClient, next: Incident): void {
  client.setQueriesData<Pages>({ queryKey: INCIDENTS_KEY }, (data) => {
    if (!data) return data;
    let changed = false;
    const pages = data.pages.map((page) => ({
      ...page,
      items: page.items.map((item) => {
        if (item.id !== next.id || item.version > next.version) return item;
        changed = true;
        return next;
      }),
    }));
    return changed ? { ...data, pages } : data;
  });
}

/** Captures all journal caches, so an optimistic change can be rolled back exactly. */
export function snapshotIncidents(client: QueryClient) {
  return client.getQueriesData<Pages>({ queryKey: INCIDENTS_KEY });
}

export function restoreIncidents(client: QueryClient, snapshot: ReturnType<typeof snapshotIncidents>): void {
  snapshot.forEach(([key, data]) => client.setQueryData(key, data));
}

export function findCachedIncident(client: QueryClient, id: number): Incident | undefined {
  for (const [, data] of snapshotIncidents(client)) {
    const found = data?.pages.flatMap((p) => p.items).find((i) => i.id === id);
    if (found) return found;
  }
  return undefined;
}
