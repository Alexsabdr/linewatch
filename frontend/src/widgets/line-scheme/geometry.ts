import type { Channel, Point, UnitState } from '@/shared/api/schemas';

export const VIEW_WIDTH = 1200;
export const VIEW_HEIGHT = 380;
export const BELT_Y = 214;
const MARGIN = 110;

export function stationX(index: number, count: number): number {
  if (count <= 1) return VIEW_WIDTH / 2;
  return MARGIN + (index * (VIEW_WIDTH - 2 * MARGIN)) / (count - 1);
}

/** SVG path of a small sparkline fitted into a width × height box with its origin at the top-left. */
export function sparklinePath(points: readonly Point[], width: number, height: number): string {
  if (points.length < 2) return '';
  const values = points.map((p) => p.v);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - ((v - min) / span) * height;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

/** How hard a unit works, from its speed channel (or 1 if it has none). */
export function intensityOf(state: UnitState | undefined, channels: readonly Channel[]): number {
  const speed = channels.find((c) => c.metric === 'SPEED');
  const value = speed && state?.values.SPEED;
  if (!speed || value === undefined) return 1;
  return Math.max(0, Math.min(1.5, value / speed.nominal));
}

/** Heat relative to the warning limit of the temperature channel: 1 means "at the limit". */
export function heatOf(state: UnitState | undefined, channels: readonly Channel[]): number {
  const temperature = channels.find((c) => c.metric === 'TEMPERATURE');
  const value = state?.values.TEMPERATURE;
  if (!temperature || value === undefined) return 0.5;
  const limit = temperature.warnHigh ?? temperature.nominal * 1.2;
  const floor = temperature.nominal * 0.5;
  return Math.max(0, (value - floor) / (limit - floor));
}
