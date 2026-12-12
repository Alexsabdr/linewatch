import type {
  Incident,
  IncidentKind,
  IncidentPage,
  IncidentStats,
  IncidentStatus,
  LineSnapshot,
  MetricType,
  Point,
  Severity,
  StreamMessage,
  Unit,
} from './schemas';

export interface IncidentFilter {
  statuses?: IncidentStatus[];
  severities?: Severity[];
  unitId?: string;
  metric?: MetricType;
  kind?: IncidentKind;
  q?: string;
}

export type ConnectionStatus = 'connecting' | 'online' | 'reconnecting';

export interface StreamHandlers {
  onMessage: (message: StreamMessage) => void;
  onStatus: (status: ConnectionStatus) => void;
}

/**
 * Everything the UI needs from the server. Two implementations: the real HTTP + WebSocket backend
 * and an in-browser simulation used for the demo build.
 */
export interface LineBackend {
  getUnits(): Promise<Unit[]>;
  getState(): Promise<LineSnapshot>;
  getRecent(unitId: string, metric: MetricType): Promise<Point[]>;
  getIncidents(filter: IncidentFilter, page: number, size: number): Promise<IncidentPage>;
  getStats(): Promise<IncidentStats>;
  acknowledge(id: number, operator: string): Promise<Incident>;
  resolve(id: number): Promise<Incident>;
  /** Subscribes to the live stream; returns a function that unsubscribes. */
  subscribe(handlers: StreamHandlers): () => void;
}
