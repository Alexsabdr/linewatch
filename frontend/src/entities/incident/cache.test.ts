import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import type { Incident } from '@/shared/api/schemas';
import { findCachedIncident, patchIncident, restoreIncidents, snapshotIncidents } from './cache';

const incident = (version: number, status: Incident['status'] = 'OPEN') => ({ id: 7, version, status }) as Incident;

function clientWith(items: Incident[]) {
  const client = new QueryClient();
  client.setQueryData(['incidents', {}], {
    pages: [{ items, page: 0, size: 50, total: items.length }],
    pageParams: [0],
  });
  return client;
}

describe('incident cache', () => {
  it('replaces an incident with a newer version', () => {
    const client = clientWith([incident(0)]);
    patchIncident(client, incident(1, 'ACKNOWLEDGED'));
    expect(findCachedIncident(client, 7)?.status).toBe('ACKNOWLEDGED');
  });

  it('never goes back to an older version', () => {
    const client = clientWith([incident(2, 'RESOLVED')]);
    patchIncident(client, incident(1, 'ACKNOWLEDGED'));
    expect(findCachedIncident(client, 7)?.status).toBe('RESOLVED');
  });

  it('restores the exact previous state', () => {
    const client = clientWith([incident(0)]);
    const snapshot = snapshotIncidents(client);
    patchIncident(client, incident(0, 'RESOLVED'));
    restoreIncidents(client, snapshot);
    expect(findCachedIncident(client, 7)?.status).toBe('OPEN');
  });
});
