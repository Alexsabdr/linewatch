import { beforeEach, describe, expect, it } from 'vitest';
import type { Incident } from '@/shared/api/schemas';
import { CHART_WINDOW, channelId, useTelemetry } from './store';

const snapshot = (at: string, value: number) => ({
  at,
  openIncidents: 0,
  units: [{ unitId: 'oven-1', status: 'OK' as const, values: { TEMPERATURE: value } }],
});

describe('telemetry store', () => {
  beforeEach(() => useTelemetry.setState({ history: {}, feed: [], snapshot: null }));

  it('appends snapshot values to bounded channel history', () => {
    const { applySnapshot } = useTelemetry.getState();
    for (let i = 0; i < CHART_WINDOW + 10; i++) applySnapshot(snapshot(new Date(i * 1000).toISOString(), i));
    const series = useTelemetry.getState().history[channelId('oven-1', 'TEMPERATURE')];
    expect(series).toHaveLength(CHART_WINDOW);
    expect(series.at(-1)?.v).toBe(CHART_WINDOW + 9);
  });

  it('ignores a repeated snapshot', () => {
    const { applySnapshot } = useTelemetry.getState();
    applySnapshot(snapshot('2026-12-01T10:00:00Z', 1));
    applySnapshot(snapshot('2026-12-01T10:00:00Z', 1));
    expect(useTelemetry.getState().history[channelId('oven-1', 'TEMPERATURE')]).toHaveLength(1);
  });

  it('keeps one feed entry per incident, newest first', () => {
    const incident = { id: 1, status: 'OPEN', version: 0 } as Incident;
    const { applyIncident } = useTelemetry.getState();
    applyIncident(incident);
    applyIncident({ ...incident, id: 2 });
    applyIncident({ ...incident, status: 'ACKNOWLEDGED', version: 1 });
    expect(useTelemetry.getState().feed.map((i) => [i.id, i.version])).toEqual([
      [1, 1],
      [2, 0],
    ]);
  });
});
