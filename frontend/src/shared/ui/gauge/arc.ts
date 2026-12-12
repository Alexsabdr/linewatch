export const START_ANGLE = -225;
export const SWEEP = 270;

export function polar(cx: number, cy: number, r: number, angleDeg: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

/** SVG arc path between two angles (degrees, 0 = 3 o'clock, clockwise). */
export function arcPath(cx: number, cy: number, r: number, from: number, to: number): string {
  const [x1, y1] = polar(cx, cy, r, from);
  const [x2, y2] = polar(cx, cy, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/** Angle of a value on the scale, clamped to the dial. */
export function valueAngle(value: number, min: number, max: number): number {
  const ratio = Math.min(1, Math.max(0, (value - min) / (max - min || 1)));
  return START_ANGLE + ratio * SWEEP;
}
