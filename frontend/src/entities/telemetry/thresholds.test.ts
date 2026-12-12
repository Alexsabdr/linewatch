import { describe, expect, it } from 'vitest';
import type { Channel } from '@/shared/api/schemas';
import { describeViolation, evaluate } from './thresholds';

const pressure: Channel = {
  metric: 'PRESSURE',
  unit: 'бар',
  nominal: 180,
  warnLow: 150,
  warnHigh: 210,
  critLow: 130,
  critHigh: 230,
};

describe('evaluate', () => {
  it('matches the backend rules', () => {
    expect(evaluate(pressure, 200)).toBeNull();
    expect(evaluate(pressure, 210)).toBeNull();
    expect(evaluate(pressure, 215)?.severity).toBe('WARNING');
    expect(evaluate(pressure, 240)).toEqual({ severity: 'CRITICAL', direction: 'HIGH', limit: 230 });
    expect(evaluate(pressure, 120)).toEqual({ severity: 'CRITICAL', direction: 'LOW', limit: 130 });
  });

  it('builds the same message as the server', () => {
    const violation = evaluate(pressure, 215.25)!;
    expect(describeViolation('PRESSURE', 'бар', 215.25, violation)).toBe('Давление 215,3 бар выше порога 210,0');
  });
});
