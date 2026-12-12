import { describe, expect, it } from 'vitest';
import { START_ANGLE, SWEEP, valueAngle } from './arc';

describe('valueAngle', () => {
  it('maps the scale onto the dial and clamps', () => {
    expect(valueAngle(0, 0, 100)).toBe(START_ANGLE);
    expect(valueAngle(100, 0, 100)).toBe(START_ANGLE + SWEEP);
    expect(valueAngle(50, 0, 100)).toBe(START_ANGLE + SWEEP / 2);
    expect(valueAngle(500, 0, 100)).toBe(START_ANGLE + SWEEP);
  });
});
