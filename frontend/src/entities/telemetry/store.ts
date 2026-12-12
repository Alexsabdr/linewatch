import { create } from 'zustand';
import type { ConnectionStatus } from '@/shared/api';
import type { Incident, LineSnapshot, MetricType, Point, Unit } from '@/shared/api/schemas';
import { appendBounded } from '@/shared/lib/ring';

export const CHART_WINDOW = 240;
const FEED_LIMIT = 40;

export type ChannelId = `${string}/${MetricType}`;
export const channelId = (unitId: string, metric: MetricType): ChannelId => `${unitId}/${metric}`;

interface TelemetryState {
  units: Unit[];
  snapshot: LineSnapshot | null;
  history: Record<ChannelId, Point[]>;
  /** Latest incident changes from the stream, newest first: the event feed on the dashboard. */
  feed: Incident[];
  connection: ConnectionStatus;
  setUnits: (units: Unit[]) => void;
  seedHistory: (id: ChannelId, points: Point[]) => void;
  applySnapshot: (snapshot: LineSnapshot) => void;
  applyIncident: (incident: Incident) => void;
  setConnection: (status: ConnectionStatus) => void;
}

/**
 * Live state of the line. Snapshots arrive twice a second, so the store keeps only bounded windows
 * and components subscribe to narrow slices to avoid re-rendering the whole screen on every message.
 */
export const useTelemetry = create<TelemetryState>()((set) => ({
  units: [],
  snapshot: null,
  history: {},
  feed: [],
  connection: 'connecting',

  setUnits: (units) => set({ units: [...units].sort((a, b) => a.position - b.position) }),

  seedHistory: (id, points) =>
    set((state) => ({ history: { ...state.history, [id]: points.slice(-CHART_WINDOW) } })),

  applySnapshot: (snapshot) =>
    set((state) => {
      const history = { ...state.history };
      for (const unit of snapshot.units) {
        for (const [metric, value] of Object.entries(unit.values)) {
          if (value === undefined) continue;
          const id = channelId(unit.unitId, metric as MetricType);
          const series = history[id] ?? [];
          if (series.at(-1)?.t === snapshot.at) continue;
          history[id] = appendBounded(series, { t: snapshot.at, v: value }, CHART_WINDOW);
        }
      }
      return { snapshot, history };
    }),

  applyIncident: (incident) =>
    set((state) => ({
      feed: [incident, ...state.feed.filter((i) => i.id !== incident.id)].slice(0, FEED_LIMIT),
    })),

  setConnection: (connection) => set({ connection }),
}));

export const selectUnitState = (unitId: string) => (s: TelemetryState) =>
  s.snapshot?.units.find((u) => u.unitId === unitId);
