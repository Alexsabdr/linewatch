import { describe, expect, it } from 'vitest';
import { reconnectDelay } from './liveSocket';

describe('reconnectDelay', () => {
  it('grows exponentially and is capped', () => {
    const mid = () => 0.5;
    expect(reconnectDelay(0, mid)).toBe(375);
    expect(reconnectDelay(3, mid)).toBe(3000);
    expect(reconnectDelay(20, mid)).toBe(11250);
  });

  it('adds jitter within half of the base delay', () => {
    expect(reconnectDelay(2, () => 0)).toBe(1000);
    expect(reconnectDelay(2, () => 1)).toBe(2000);
  });
});
