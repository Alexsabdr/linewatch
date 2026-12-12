import { describe, expect, it } from 'vitest';
import { appendBounded, downsampleMinMax } from './ring';

describe('appendBounded', () => {
  it('keeps the last items and does not mutate the input', () => {
    const input = [1, 2, 3];
    expect(appendBounded(input, 4, 3)).toEqual([2, 3, 4]);
    expect(input).toEqual([1, 2, 3]);
  });
});

describe('downsampleMinMax', () => {
  it('keeps spikes that plain sampling would lose', () => {
    const series = Array.from({ length: 1000 }, (_, i) => (i === 517 ? 99 : 1));
    const reduced = downsampleMinMax(series, 50, (v) => v);
    expect(reduced.length).toBeLessThanOrEqual(50);
    expect(reduced).toContain(99);
  });

  it('returns short series as is', () => {
    expect(downsampleMinMax([3, 1, 2], 10, (v) => v)).toEqual([3, 1, 2]);
  });
});
