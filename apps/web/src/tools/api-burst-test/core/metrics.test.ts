import { describe, expect, it, vi } from 'vitest';
import {
  calculateLatencyMetrics,
  calculatePercentile,
  calculateRps,
  generateHistogramBuckets,
  ReservoirSampler,
  RunningStats,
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

describe('ReservoirSampler', () => {
  it('keeps every value until it is full and hands out copies', () => {
    const sampler = new ReservoirSampler(3);
    [5, 6].forEach((v) => sampler.add(v));
    sampler.getSamples().push(99);
    expect(sampler.getSamples()).toEqual([5, 6]);
    expect(sampler.getTotalCount()).toBe(2);
  });

  it('replaces or drops values once full, depending on the random draw', () => {
    const random = vi.spyOn(Math, 'random');
    const sampler = new ReservoirSampler(3);
    [1, 2, 3].forEach((v) => sampler.add(v));
    random.mockReturnValue(0.5); // floor(0.5 * 4) = 2: replaces the third value
    sampler.add(4);
    expect(sampler.getSamples()).toEqual([1, 2, 4]);
    random.mockReturnValue(0.9); // floor(0.9 * 5) = 4: outside the reservoir
    sampler.add(5);
    expect(sampler.getSamples()).toEqual([1, 2, 4]);
    expect(sampler.getTotalCount()).toBe(5);
  });

  it('holds at most 1000 values by default and can be reset', () => {
    const sampler = new ReservoirSampler();
    for (let i = 0; i < 1500; i++) sampler.add(i);
    expect(sampler.getSamples()).toHaveLength(1000);
    expect(sampler.getTotalCount()).toBe(1500);
    sampler.reset();
    expect(sampler.getSamples()).toEqual([]);
    expect(sampler.getTotalCount()).toBe(0);
  });
});

describe('RunningStats', () => {
  const expectEmpty = (stats: RunningStats) => {
    expect([
      stats.getCount(), stats.getSum(), stats.getMean(), stats.getMin(),
      stats.getMax(), stats.getVariance(), stats.getStdDev(),
    ]).toEqual([0, 0, 0, 0, 0, 0, 0]);
  };

  it('reports zeros before the first value and after a reset', () => {
    const stats = new RunningStats();
    expectEmpty(stats);
    stats.add(7);
    stats.reset();
    expectEmpty(stats);
  });

  it('computes the sample variance', () => {
    const stats = new RunningStats();
    // mean 5, squared deviations add up to 32, sample variance 32 / 7
    [2, 4, 4, 4, 5, 5, 7, 9].forEach((v) => stats.add(v));
    expect(stats.getCount()).toBe(8);
    expect(stats.getSum()).toBe(40);
    expect(stats.getMean()).toBeCloseTo(5);
    expect(stats.getMin()).toBe(2);
    expect(stats.getMax()).toBe(9);
    expect(stats.getVariance()).toBeCloseTo(32 / 7);
    expect(stats.getStdDev()).toBeCloseTo(Math.sqrt(32 / 7));
  });

  it('has no variance for a single value', () => {
    const stats = new RunningStats();
    stats.add(3);
    expect(stats.getVariance()).toBe(0);
  });
});
