import { formatDuration, formatFileSize } from '@/lib/format';
import type { BurstTestResults } from './types';

// The summary looks like the output of `hey`, and scripts read the CSV: both are
// English in every language of the page
const LOCALE = 'en-US';

export function toSummaryText(results: BurstTestResults): string {
  const { latency, statusCodes } = results;
  const time = (ms: number) => formatDuration(ms, LOCALE);
  return [
    'Summary:',
    `  Total:        ${time(results.totalTimeMs)}`,
    `  Slowest:      ${time(latency.max)}`,
    `  Fastest:      ${time(latency.min)}`,
    `  Average:      ${time(latency.avg)}`,
    `  Requests/sec: ${results.rps.toFixed(4)}`,
    '',
    `  Total data:   ${formatFileSize(results.totalDataBytes, LOCALE)}`,
    `  Size/request: ${formatFileSize(results.avgSizeBytes, LOCALE)}`,
    '',
    'Latency distribution:',
    `  50% in ${time(latency.p50)}`,
    `  90% in ${time(latency.p90)}`,
    `  95% in ${time(latency.p95)}`,
    `  99% in ${time(latency.p99)}`,
    '',
    'Status code distribution:',
    ...Object.entries(statusCodes).map(
      ([code, count]) => `  [${code}] ${count} responses`
    ),
  ].join('\n');
}

export function toCsv(results: BurstTestResults): string {
  const { latency, errors, statusCodes } = results;
  const rows: [string, string | number][] = [
    ['Metric', 'Value'],
    ['Total Requests', results.totalRequests],
    ['Success Requests', results.successRequests],
    ['Failed Requests', results.failedRequests],
    ['Total Time (ms)', results.totalTimeMs.toFixed(2)],
    ['RPS', results.rps.toFixed(4)],
    ['Total Data (bytes)', results.totalDataBytes],
    ['Avg Size (bytes)', results.avgSizeBytes],
    ['Latency Avg (ms)', latency.avg.toFixed(2)],
    ['Latency Min (ms)', latency.min.toFixed(2)],
    ['Latency Max (ms)', latency.max.toFixed(2)],
    ['Latency p50 (ms)', latency.p50.toFixed(2)],
    ['Latency p90 (ms)', latency.p90.toFixed(2)],
    ['Latency p95 (ms)', latency.p95.toFixed(2)],
    ['Latency p99 (ms)', latency.p99.toFixed(2)],
    ...Object.entries(statusCodes).map(([code, count]): [string, number] => [
      `Status ${code}`,
      count,
    ]),
    ['Errors - Timeout', errors.timeout],
    ['Errors - CORS', errors.cors],
    ['Errors - Network', errors.network],
    ['Errors - Aborted', errors.aborted],
    ['Errors - HTTP 4xx', errors.http4xx],
    ['Errors - HTTP 5xx', errors.http5xx],
  ];
  return rows.map((row) => row.join(',')).join('\n');
}
