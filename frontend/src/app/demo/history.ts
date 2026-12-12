import { describeViolation } from '@/entities/telemetry/thresholds';
import type { Incident, Severity, Unit } from '@/shared/api/schemas';
import { seededRandom } from '@/shared/lib/random';

const DAY_MS = 86_400_000;

/**
 * A realistic journal for the demo: tens of thousands of past incidents over the last months, newest
 * first. Everything older than a day is closed, the last day has a mix of states.
 */
export function generateHistory(units: Unit[], count: number, now: number, seed = 2026): Incident[] {
  const random = seededRandom(seed);
  const channels = units.flatMap((u) => u.channels.map((c) => ({ unit: u, channel: c })));
  const span = 90 * DAY_MS;
  const incidents: Incident[] = [];

  for (let i = 0; i < count; i++) {
    // Squaring the random value packs more incidents into recent days, like a real growing journal.
    const age = Math.floor(random() ** 1.6 * span) + 60_000;
    const createdAt = now - age;
    const { unit, channel } = channels[Math.floor(random() * channels.length)];
    const severity: Severity = random() < 0.78 ? 'WARNING' : 'CRITICAL';
    const anomaly = random() < 0.12;
    const high = channel.warnHigh ?? channel.nominal * 1.3;
    const crit = channel.critHigh ?? high * 1.2;
    const limit = severity === 'CRITICAL' ? crit : high;
    const value = Math.round(limit * (1 + random() * 0.06) * 10) / 10;

    const recent = age < DAY_MS;
    const roll = random();
    const status = !recent || roll < 0.6 ? 'RESOLVED' : roll < 0.8 ? 'ACKNOWLEDGED' : 'OPEN';
    const ackDelay = 20_000 + random() * 300_000;
    const acknowledged = status !== 'OPEN' && random() < 0.85;

    incidents.push({
      id: count - i,
      unitId: unit.id,
      metric: channel.metric,
      kind: anomaly ? 'ANOMALY' : 'THRESHOLD',
      severity: anomaly ? 'WARNING' : severity,
      status,
      message: anomaly
        ? `Нетипичное поведение сигнала (оценка аномальности ${(0.7 + random() * 0.3).toFixed(2).replace('.', ',')})`
        : describeViolation(channel.metric, channel.unit, value, { severity, direction: 'HIGH', limit }),
      triggerValue: value,
      createdAt: new Date(createdAt).toISOString(),
      acknowledgedAt: acknowledged ? new Date(createdAt + ackDelay).toISOString() : null,
      acknowledgedBy: acknowledged ? OPERATORS[Math.floor(random() * OPERATORS.length)] : null,
      resolvedAt: status === 'RESOLVED' ? new Date(createdAt + ackDelay + random() * 900_000).toISOString() : null,
      version: status === 'OPEN' ? 0 : status === 'ACKNOWLEDGED' ? 1 : 2,
    });
  }
  return incidents.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
}

const OPERATORS = ['Смирнов А.', 'Козлова Е.', 'Галиев Р.', 'Петров Д.', 'Хабибуллина Л.'];
