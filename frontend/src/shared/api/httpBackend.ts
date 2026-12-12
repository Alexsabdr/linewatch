import { z } from 'zod';
import { liveStreamUrl } from '@/shared/config/env';
import type { LineBackend } from './backend';
import { request } from './http';
import { openLiveSocket } from './liveSocket';
import {
  incidentPageSchema,
  incidentSchema,
  incidentStatsSchema,
  lineSnapshotSchema,
  pointSchema,
  unitSchema,
} from './schemas';

export const httpBackend: LineBackend = {
  getUnits: () => request(z.array(unitSchema), '/units'),
  getState: () => request(lineSnapshotSchema, '/line/state'),
  getRecent: (unitId, metric) =>
    request(z.array(pointSchema), `/units/${encodeURIComponent(unitId)}/channels/${metric}/recent`),
  getIncidents: (filter, page, size) =>
    request(incidentPageSchema, '/incidents', {
      query: {
        status: filter.statuses,
        severity: filter.severities,
        unitId: filter.unitId,
        metric: filter.metric,
        kind: filter.kind,
        q: filter.q?.trim(),
        page,
        size,
      },
    }),
  getStats: () => request(incidentStatsSchema, '/incidents/stats'),
  acknowledge: (id, operator) =>
    request(incidentSchema, `/incidents/${id}/acknowledge`, { method: 'POST', body: JSON.stringify({ operator }) }),
  resolve: (id) => request(incidentSchema, `/incidents/${id}/resolve`, { method: 'POST' }),
  subscribe: (handlers) => openLiveSocket(liveStreamUrl(), handlers),
};
