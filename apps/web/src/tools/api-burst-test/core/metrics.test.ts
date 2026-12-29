import { describe, expect, it } from 'vitest';
import {
  calculateLatencyMetrics,
  calculatePercentile,
  calculateRps,
  generateHistogramBuckets,
} from './metrics';

describe('calculatePercentile', () => {
  it('returns 0 without samples and the only value for one sample', () => {
    expect(calculatePercentile([], 95)).toBe(0);
    expect(calculatePercentile([42], 1)).toBe(42);
  });

  it('returns the exact sample when the rank is a whole number', () => {
    expect(calculatePercentile([10, 20, 30, 40, 50], 0)).toBe(10);
    expect(calculatePercentile([10, 20, 30, 40, 50], 50)).toBe(30);
    expect(calculatePercentile([10, 20, 30, 40, 50], 100)).toBe(50);
  });

  it('interpolates between the two nearest samples', () => {
    // rank = 0.9 * 3 = 2.7, so 30 + 0.7 * 10
    expect(calculatePercentile([10, 20, 30, 40], 90)).toBeCloseTo(37);
    // rank = 0.25 * 1, so 100 + 0.25 * 100
    expect(calculatePercentile([100, 200], 25)).toBeCloseTo(125);
  });
});

describe('calculateLatencyMetrics', () => {
  it('returns zeros without samples', () => {
    expect(calculateLatencyMetrics([])).toEqual({
      avg: 0, min: 0, max: 0, p50: 0, p90: 0, p95: 0, p99: 0,
    });
  });

  it('summarises 1 to 101 in any order without changing the input', () => {
    // With 101 consecutive integers the percentile p is exactly p + 1
    const samples = Array.from({ length: 101 }, (_, i) => 101 - i);
    const metrics = calculateLatencyMetrics(samples);
    expect(samples[0]).toBe(101);
    expect(metrics.avg).toBeCloseTo(51);
    expect(metrics.min).toBe(1);
    expect(metrics.max).toBe(101);
    expect(metrics.p50).toBeCloseTo(51);
    expect(metrics.p90).toBeCloseTo(91);
    expect(metrics.p95).toBeCloseTo(96);
    expect(metrics.p99).toBeCloseTo(100);
  });

  it('measures the lower percentiles too', () => {
    const samples = Array.from({ length: 101 }, (_, i) => i + 1);
    const { p10, p25, p75 } = calculateLatencyMetrics(samples);
    expect(p10).toBeCloseTo(11);
    expect(p25).toBeCloseTo(26);
    expect(p75).toBeCloseTo(76);
  });

  it('orders samples by value and not alphabetically', () => {
    expect(calculateLatencyMetrics([9, 100, 20])).toMatchObject({
      min: 9, p50: 20, max: 100,
    });
  });
});

describe('generateHistogramBuckets', () => {
  it('returns no buckets without samples', () => {
    expect(generateHistogramBuckets([])).toEqual([]);
  });

  it('puts identical samples in one labelled bucket', () => {
    const buckets = generateHistogramBuckets([250, 250, 250]);
    expect(buckets).toHaveLength(1);
    expect(buckets[0]).toMatchObject({ rangeStart: 250, count: 3, label: '0.250s' });
  });

  it('splits the range evenly and counts edges in the upper bucket', () => {
    // 0..100 in 4 buckets: [0,25) [25,50) [50,75) [75,100]
    const buckets = generateHistogramBuckets([100, 0, 24, 25, 50, 74, 75, 99], 4);
    expect(buckets.map((b) => [b.rangeStart, b.rangeEnd, b.count])).toEqual([
      [0, 25, 2],
      [25, 50, 1],
      [50, 75, 2],
      [75, 100, 3],
    ]);
    expect(buckets.map((b) => b.label)).toEqual(['0.000s', '0.025s', '0.050s', '0.075s']);
  });

  it('counts every sample once in spite of rounding', () => {
    // 1.1 + 10 * 0.56 is slightly less than 6.7
    const buckets = generateHistogramBuckets([1.1, 6.7]);
    expect(buckets.map((b) => b.count)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
    expect(buckets.at(-1)!.rangeEnd).toBe(6.7);
    const samples = Array.from({ length: 500 }, (_, i) => 0.1 + i * 0.37);
    expect(generateHistogramBuckets(samples).reduce((sum, b) => sum + b.count, 0)).toBe(500);
  });

  it('uses ten buckets by default', () => {
    const buckets = generateHistogramBuckets([0, 1000]);
    expect(buckets.map((b) => b.count)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  });
});

describe('calculateRps', () => {
  it('divides requests by seconds', () => {
    expect(calculateRps(50, 2000)).toBe(25);
    expect(calculateRps(1, 250)).toBe(4);
  });

  it('returns 0 when no time has passed', () => {
    expect(calculateRps(10, 0)).toBe(0);
    expect(calculateRps(10, -5)).toBe(0);
  });
});
