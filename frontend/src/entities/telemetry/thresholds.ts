import type { Channel, MetricType, Severity } from '@/shared/api/schemas';

export interface Violation {
  severity: Severity;
  direction: 'HIGH' | 'LOW';
  limit: number;
}

/** Same rules as the backend ThresholdEvaluator: critical limits first, missing limits ignored. */
export function evaluate(channel: Channel, value: number): Violation | null {
  const { critHigh, critLow, warnHigh, warnLow } = channel;
  if (critHigh !== null && value > critHigh) return { severity: 'CRITICAL', direction: 'HIGH', limit: critHigh };
  if (critLow !== null && value < critLow) return { severity: 'CRITICAL', direction: 'LOW', limit: critLow };
  if (warnHigh !== null && value > warnHigh) return { severity: 'WARNING', direction: 'HIGH', limit: warnHigh };
  if (warnLow !== null && value < warnLow) return { severity: 'WARNING', direction: 'LOW', limit: warnLow };
  return null;
}

export const METRIC_LABEL: Record<MetricType, string> = {
  TEMPERATURE: 'Температура',
  VIBRATION: 'Вибрация',
  PRESSURE: 'Давление',
  SPEED: 'Скорость',
};

const ru = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function describeViolation(metric: MetricType, unit: string, value: number, violation: Violation): string {
  const side = violation.direction === 'HIGH' ? 'выше' : 'ниже';
  return `${METRIC_LABEL[metric]} ${ru.format(value)} ${unit} ${side} порога ${ru.format(violation.limit)}`;
}
