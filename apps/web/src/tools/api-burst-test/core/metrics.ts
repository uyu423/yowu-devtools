import type { HistogramBucket, LatencyMetrics } from '../types';

/** Percentile of a sorted array, interpolated between its neighbours */
export function calculatePercentile(
  sortedValues: number[],
  percentile: number
): number {
  if (sortedValues.length === 0) return 0;
  const index = (percentile / 100) * (sortedValues.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;
  return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
}

export function calculateLatencyMetrics(
  latencySamples: number[]
): LatencyMetrics {
  if (latencySamples.length === 0) {
    return { avg: 0, min: 0, max: 0, p50: 0, p90: 0, p95: 0, p99: 0 };
  }
  const sorted = [...latencySamples].sort((a, b) => a - b);
  const sum = sorted.reduce((total, value) => total + value, 0);
  return {
    avg: sum / sorted.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    p10: calculatePercentile(sorted, 10),
    p25: calculatePercentile(sorted, 25),
    p50: calculatePercentile(sorted, 50),
    p75: calculatePercentile(sorted, 75),
    p90: calculatePercentile(sorted, 90),
    p95: calculatePercentile(sorted, 95),
    p99: calculatePercentile(sorted, 99),
  };
}

/** For example "0.500s" */
const formatBucketLabel = (ms: number) => `${(ms / 1000).toFixed(3)}s`;

/** Counts the samples in ranges of the same width, like the output of `hey` */
export function generateHistogramBuckets(
  latencySamples: number[],
  bucketCount: number = 10
): HistogramBucket[] {
  if (latencySamples.length === 0) return [];

  const sorted = [...latencySamples].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  if (min === max) {
    return [
      {
        rangeStart: min,
        rangeEnd: max + 1,
        count: sorted.length,
        label: formatBucketLabel(min),
      },
    ];
  }

  const bucketSize = (max - min) / bucketCount;
  const counts = Array<number>(bucketCount).fill(0);
  for (const sample of sorted) {
    // The slowest sample belongs to the last bucket
    counts[Math.min(bucketCount - 1, Math.floor((sample - min) / bucketSize))]++;
  }

  return counts.map((count, i) => {
    const rangeStart = min + i * bucketSize;
    return {
      rangeStart,
      rangeEnd: i === bucketCount - 1 ? max : min + (i + 1) * bucketSize,
      count,
      label: formatBucketLabel(rangeStart),
    };
  });
}

/** Requests per second */
export function calculateRps(requestCount: number, durationMs: number): number {
  if (durationMs <= 0) return 0;
  return requestCount / (durationMs / 1000);
}
