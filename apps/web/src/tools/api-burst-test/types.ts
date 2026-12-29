import type { KeyValueItem } from '@/lib/http/editableRequest';

export type BurstHttpMethod =
  | 'GET'
  | 'POST'
  | 'PUT'
  | 'DELETE'
  | 'HEAD'
  | 'OPTIONS';

export type BurstBodyMode = 'raw' | 'json' | 'form';

/**
 * What to do with the body of a response, from fast to slow:
 * - `cancel`: do not load it, so its size is unknown
 * - `stream`: load it without decoding
 * - `full`: load and decode it
 */
export type BodyHandlingMode = 'cancel' | 'stream' | 'full';

export interface BurstBody {
  mode: BurstBodyMode;
  text: string;
}

/** The value of the other type stays, so that the user can switch back */
export interface LoadMode {
  type: 'requests' | 'duration';
  /** Number of requests */
  n: number;
  durationMs: number;
}

export interface RateLimit {
  type: 'none' | 'global' | 'perWorker';
  /** Requests per second */
  qps: number;
}

export interface ApiBurstTestState {
  url: string;
  method: BurstHttpMethod;
  params: KeyValueItem[];
  headers: KeyValueItem[];
  body: BurstBody;
  /** Only with the extension */
  includeCookies: boolean;

  concurrency: number;
  /** Allows a higher concurrency. The browser and the server choose the protocol. */
  useHttp2: boolean;
  loadMode: LoadMode;
  rateLimit: RateLimit;
  timeoutMs: number;
  bodyHandling: BodyHandlingMode;
}

/** In milliseconds */
export interface LatencyMetrics {
  avg: number;
  min: number;
  max: number;
  /** The lower percentiles are missing when nothing was measured */
  p10?: number;
  p25?: number;
  p50: number;
  p75?: number;
  p90: number;
  p95: number;
  p99: number;
}

/** From the Resource Timing API, null where the browser says nothing */
export interface NetworkTimingInfo {
  /** For example "h2" */
  protocol: string | null;
  /** Without this header, other origins hide their times */
  hasTimingAllowOrigin: boolean;
  /** Without the time in the queue of the browser */
  avgNetworkLatencyMs: number | null;
  avgStalledMs: number | null;
  sampleCount: number;
}

/** Number of failed requests by reason */
export interface ErrorBreakdown {
  timeout: number;
  cors: number;
  network: number;
  aborted: number;
  http4xx: number;
  http5xx: number;
}

/** One second of the test */
export interface TimeSeriesPoint {
  /** End of the second, in ms since the start */
  timestamp: number;
  rps: number;
  /** Null without responses */
  avgLatencyMs: number | null;
  /** All errors up to here */
  errorCount: number;
}

export interface HistogramBucket {
  rangeStart: number;
  rangeEnd: number;
  count: number;
  /** For the exported file, for example "0.500s" */
  label: string;
}

export interface BurstTestResults {
  totalRequests: number;
  successRequests: number;
  failedRequests: number;
  totalTimeMs: number;
  rps: number;
  peakRps: number;
  totalDataBytes: number;
  avgSizeBytes: number;
  /** Unix time in ms */
  startTime: number;
  endTime: number;
  latency: LatencyMetrics;
  networkTiming: NetworkTimingInfo;
  histogramBuckets: HistogramBucket[];
  timeSeries: TimeSeriesPoint[];
  statusCodes: Record<number, number>;
  errors: ErrorBreakdown;
}

export interface BurstProgress {
  completedRequests: number;
  totalRequests: number;
  elapsedMs: number;
  durationMs: number;
  currentRps: number;
  isRunning: boolean;
  /** Requests without an answer yet */
  effectiveConcurrency: number;
}
