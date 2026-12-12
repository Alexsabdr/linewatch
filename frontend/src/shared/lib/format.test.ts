import { describe, expect, it } from 'vitest';
import { formatAgo, formatNumber } from './format';

describe('format', () => {
  it('formats numbers the Russian way', () => {
    expect(formatNumber(1234.56, 1)).toBe('1 234,6');
    expect(formatNumber(undefined)).toBe('—');
  });

  it('formats relative time compactly', () => {
    const now = Date.parse('2026-12-01T12:00:00Z');
    expect(formatAgo('2026-12-01T11:59:30Z', now)).toBe('30 с назад');
    expect(formatAgo('2026-12-01T11:15:00Z', now)).toBe('45 мин назад');
    expect(formatAgo('2026-11-29T12:00:00Z', now)).toBe('2 д назад');
  });
});
