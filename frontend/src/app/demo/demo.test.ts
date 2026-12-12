import { describe, expect, it } from 'vitest';
import { matches } from './demoBackend';
import { generateHistory } from './history';
import { DEMO_LINE } from './lineConfig';

const NOW = Date.parse('2026-12-01T12:00:00Z');

describe('demo history', () => {
  it('is deterministic and sorted newest first', () => {
    const a = generateHistory(DEMO_LINE, 500, NOW);
    const b = generateHistory(DEMO_LINE, 500, NOW);
    expect(a).toEqual(b);
    expect(a.every((x, i) => i === 0 || a[i - 1].createdAt >= x.createdAt)).toBe(true);
  });

  it('leaves only a few incidents open', () => {
    const open = generateHistory(DEMO_LINE, 5000, NOW).filter((i) => i.status === 'OPEN');
    expect(open.length).toBeGreaterThan(0);
    expect(open.length).toBeLessThanOrEqual(12);
  });

  it('filters like the backend', () => {
    const journal = generateHistory(DEMO_LINE, 2000, NOW);
    const filtered = journal.filter(matches({ unitId: 'press-1', severities: ['CRITICAL'], q: 'ДАВЛЕНИЕ' }));
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((i) => i.unitId === 'press-1' && i.severity === 'CRITICAL')).toBe(true);
    expect(filtered.every((i) => i.message.toLowerCase().includes('давление'))).toBe(true);
  });
});
