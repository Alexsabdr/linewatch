/** Appends to a bounded list without mutating it: keeps the last `limit` items. */
export function appendBounded<T>(list: readonly T[], item: T, limit: number): T[] {
  const next = list.length >= limit ? list.slice(list.length - limit + 1) : list.slice();
  next.push(item);
  return next;
}

/**
 * Reduces a series to at most `target` points by keeping the min and max of each bucket, so spikes
 * survive the reduction (plain sampling would silently drop them).
 */
export function downsampleMinMax<T>(points: readonly T[], target: number, value: (p: T) => number): T[] {
  if (points.length <= target || target < 4) return points.slice();
  const bucketSize = Math.ceil(points.length / (target / 2));
  const result: T[] = [];
  for (let start = 0; start < points.length; start += bucketSize) {
    const bucket = points.slice(start, start + bucketSize);
    let min = bucket[0];
    let max = bucket[0];
    for (const p of bucket) {
      if (value(p) < value(min)) min = p;
      if (value(p) > value(max)) max = p;
    }
    const [first, second] = bucket.indexOf(min) <= bucket.indexOf(max) ? [min, max] : [max, min];
    result.push(first);
    if (second !== first) result.push(second);
  }
  return result;
}
