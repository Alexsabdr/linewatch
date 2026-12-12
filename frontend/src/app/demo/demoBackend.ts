import { describeViolation, evaluate } from '@/entities/telemetry/thresholds';
import type { ConnectionStatus, IncidentFilter, LineBackend, StreamHandlers } from '@/shared/api/backend';
import { ApiError } from '@/shared/api/errors';
import type {
  Channel,
  Incident,
  IncidentStats,
  LineSnapshot,
  MetricType,
  Point,
  StreamMessage,
  UnitStatus,
} from '@/shared/api/schemas';
import { seededRandom } from '@/shared/lib/random';
import { generateHistory } from './history';
import { DEMO_LINE } from './lineConfig';
import { Signal } from './signal';

const TICK_MS = 250;
const SNAPSHOT_MS = 500;
const WINDOW = 240;
const RECOVER_AFTER = 20;
const FAULT_PROBABILITY = 0.0012;
const FAULT_DURATION_MS = 25_000;
const HISTORY_SIZE = 50_000;
const LATENCY_MS = 250;

type Key = `${string}/${MetricType}`;
const keyOf = (unitId: string, metric: MetricType): Key => `${unitId}/${metric}`;
const delay = <T>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), LATENCY_MS));

/**
 * The whole backend running in the browser: signals, threshold incidents with the same hysteresis as
 * the server, a journal with history and the live stream. Used for the GitHub Pages demo.
 */
export class DemoBackend implements LineBackend {
  private readonly random = seededRandom(7);
  private readonly signals = new Map<Key, Signal>();
  private readonly windows = new Map<Key, Point[]>();
  private readonly normalStreak = new Map<Key, number>();
  private readonly subscribers = new Set<StreamHandlers>();
  private incidents: Incident[] | undefined;
  private nextId = HISTORY_SIZE + 1;
  private timers: ReturnType<typeof setInterval>[] = [];

  constructor() {
    for (const unit of DEMO_LINE) {
      for (const channel of unit.channels) {
        const target = (channel.critHigh ?? channel.warnHigh ?? channel.nominal * 1.5) * 1.03;
        this.signals.set(keyOf(unit.id, channel.metric), new Signal(channel.nominal, 0.02, target, this.random));
      }
    }
    // Pre-fill the chart windows so the screen is not empty for the first minute.
    const now = Date.now();
    for (let t = now - WINDOW * TICK_MS; t < now; t += TICK_MS) this.sample(t, false);
  }

  getUnits = () => delay(DEMO_LINE);

  getState = () => delay(this.snapshot());

  getRecent = (unitId: string, metric: MetricType) => delay([...(this.windows.get(keyOf(unitId, metric)) ?? [])]);

  getIncidents = (filter: IncidentFilter, page: number, size: number) => {
    const matching = this.journal().filter(matches(filter));
    return delay({ items: matching.slice(page * size, (page + 1) * size), page, size, total: matching.length });
  };

  getStats = (): Promise<IncidentStats> => {
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const journal = this.journal();
    const lastDay = journal.filter((i) => i.createdAt >= since);
    const bySeverity: IncidentStats['lastDayBySeverity'] = {};
    const byUnit: Record<string, number> = {};
    const hourly: Record<string, number[]> = {};
    const sinceMs = Date.parse(since);
    for (const i of lastDay) {
      const bucket = Math.min(23, Math.floor((Date.parse(i.createdAt) - sinceMs) / 3_600_000));
      (hourly[i.unitId] ??= Array<number>(24).fill(0))[bucket]++;
      bySeverity[i.severity] = (bySeverity[i.severity] ?? 0) + 1;
      byUnit[i.unitId] = (byUnit[i.unitId] ?? 0) + 1;
    }
    return delay({
      open: journal.filter((i) => i.status === 'OPEN').length,
      acknowledged: journal.filter((i) => i.status === 'ACKNOWLEDGED').length,
      lastDayTotal: lastDay.length,
      lastDayBySeverity: bySeverity,
      lastDayByUnit: byUnit,
      lastDayHourly: hourly,
    });
  };

  acknowledge = (id: number, operator: string) =>
    this.change(id, 'ACKNOWLEDGED', (i) => {
      if (i.status !== 'OPEN') throw conflict(i);
      return { ...i, status: 'ACKNOWLEDGED', acknowledgedBy: operator, acknowledgedAt: new Date().toISOString() };
    });

  resolve = (id: number) =>
    this.change(id, 'RESOLVED', (i) => {
      if (i.status === 'RESOLVED') throw conflict(i);
      return { ...i, status: 'RESOLVED', resolvedAt: new Date().toISOString() };
    });

  subscribe = (handlers: StreamHandlers) => {
    this.subscribers.add(handlers);
    this.emitStatus('connecting');
    setTimeout(() => handlers.onStatus('online'), 300);
    if (this.timers.length === 0) {
      this.timers = [
        setInterval(() => this.sample(Date.now(), true), TICK_MS),
        setInterval(() => this.broadcast({ type: 'snapshot', snapshot: this.snapshot() }), SNAPSHOT_MS),
      ];
    }
    return () => {
      this.subscribers.delete(handlers);
      if (this.subscribers.size === 0) {
        this.timers.forEach(clearInterval);
        this.timers = [];
      }
    };
  };

  private journal(): Incident[] {
    this.incidents ??= generateHistory(DEMO_LINE, HISTORY_SIZE, Date.now());
    return this.incidents;
  }

  private sample(now: number, live: boolean) {
    for (const unit of DEMO_LINE) {
      for (const channel of unit.channels) {
        const key = keyOf(unit.id, channel.metric);
        const signal = this.signals.get(key)!;
        if (live && !signal.inFault(now) && this.random() < FAULT_PROBABILITY) {
          signal.startFault(now, FAULT_DURATION_MS);
        }
        const value = signal.next(now);
        const window = this.windows.get(key) ?? [];
        window.push({ t: new Date(now).toISOString(), v: value });
        if (window.length > WINDOW) window.shift();
        this.windows.set(key, window);
        if (live) this.check(unit.id, channel, value);
      }
    }
  }

  private check(unitId: string, channel: Channel, value: number) {
    const key = keyOf(unitId, channel.metric);
    const active = this.journal().find(
      // Only incidents of the live process are tracked; generated history waits for the operator.
      (i) =>
        i.id > HISTORY_SIZE &&
        i.unitId === unitId &&
        i.metric === channel.metric &&
        i.kind === 'THRESHOLD' &&
        i.status !== 'RESOLVED',
    );
    const violation = evaluate(channel, value);
    if (violation) {
      this.normalStreak.delete(key);
      const message = describeViolation(channel.metric, channel.unit, value, violation);
      if (!active) {
        const incident: Incident = {
          id: this.nextId++,
          unitId,
          metric: channel.metric,
          kind: 'THRESHOLD',
          severity: violation.severity,
          status: 'OPEN',
          message,
          triggerValue: value,
          createdAt: new Date().toISOString(),
          acknowledgedAt: null,
          acknowledgedBy: null,
          resolvedAt: null,
          version: 0,
        };
        this.journal().unshift(incident);
        this.broadcast({ type: 'incident', change: 'OPENED', incident });
      } else if (violation.severity === 'CRITICAL' && active.severity === 'WARNING') {
        this.replace(
          { ...active, severity: 'CRITICAL', message, triggerValue: value, version: active.version + 1 },
          'ESCALATED',
        );
      }
      return;
    }
    const streak = (this.normalStreak.get(key) ?? 0) + 1;
    this.normalStreak.set(key, streak);
    if (streak >= RECOVER_AFTER && active) {
      this.normalStreak.delete(key);
      this.replace(
        { ...active, status: 'RESOLVED', resolvedAt: new Date().toISOString(), version: active.version + 1 },
        'RESOLVED',
      );
    }
  }

  private snapshot(): LineSnapshot {
    // The diagram reflects the live process only: generated history does not light up the units.
    const active = this.journal().filter((i) => i.status !== 'RESOLVED' && i.id > HISTORY_SIZE);
    const units = DEMO_LINE.map((unit) => {
      const worst = active.filter((i) => i.unitId === unit.id).map((i) => i.severity);
      const status: UnitStatus = worst.includes('CRITICAL') ? 'CRITICAL' : worst.length ? 'WARNING' : 'OK';
      const values: Partial<Record<MetricType, number>> = {};
      for (const c of unit.channels) values[c.metric] = this.windows.get(keyOf(unit.id, c.metric))?.at(-1)?.v;
      return { unitId: unit.id, status, values };
    });
    return {
      at: new Date().toISOString(),
      units,
      openIncidents: this.journal().filter((i) => i.status === 'OPEN').length,
    };
  }

  private async change(id: number, change: 'ACKNOWLEDGED' | 'RESOLVED', apply: (i: Incident) => Incident) {
    await delay(null);
    const current = this.journal().find((i) => i.id === id);
    if (!current) throw new ApiError(404, 'Инцидент не найден');
    const updated = { ...apply(current), version: current.version + 1 };
    this.replace(updated, change);
    return updated;
  }

  private replace(incident: Incident, change: Extract<StreamMessage, { type: 'incident' }>['change']) {
    const journal = this.journal();
    journal[journal.findIndex((i) => i.id === incident.id)] = incident;
    this.broadcast({ type: 'incident', change, incident });
  }

  private broadcast(message: StreamMessage) {
    this.subscribers.forEach((s) => s.onMessage(message));
  }

  private emitStatus(status: ConnectionStatus) {
    this.subscribers.forEach((s) => s.onStatus(status));
  }
}

function conflict(incident: Incident): ApiError {
  return new ApiError(409, 'Недопустимая смена статуса', `Инцидент ${incident.id} уже в статусе ${incident.status}`);
}

export function matches(filter: IncidentFilter): (incident: Incident) => boolean {
  const q = filter.q?.trim().toLowerCase();
  return (i) =>
    (!filter.statuses?.length || filter.statuses.includes(i.status)) &&
    (!filter.severities?.length || filter.severities.includes(i.severity)) &&
    (!filter.unitId || i.unitId === filter.unitId) &&
    (!filter.metric || i.metric === filter.metric) &&
    (!filter.kind || i.kind === filter.kind) &&
    (!q || i.message.toLowerCase().includes(q));
}
