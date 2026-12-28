/**
 * Burst Test Engine
 * 
 * Core execution engine for HTTP load testing.
 * Implements concurrent request execution with rate limiting.
 */

import type {
  ApiBurstTestState,
  BodyHandlingMode,
  BurstProgress,
  BurstTestResults,
  ErrorBreakdown,
  HistogramBucket,
  LatencyMetrics,
  NetworkTimingInfo,
  RequestSample,
  TimeSeriesPoint,
} from '../types';
import { HARD_LIMITS, NO_BODY_METHODS, getMaxConcurrency } from '../types';
import {
  calculateLatencyMetrics,
  calculateRps,
  generateHistogramBuckets,
} from './metrics';
import {
  classifyError,
  classifyHttpStatus,
  createEmptyErrorBreakdown,
} from './errors';

/**
 * Progress callback type
 */
export type ProgressCallback = (progress: BurstProgress) => void;

/**
 * Request executor function type (for extension integration)
 */
export type RequestExecutor = (
  url: string,
  options: RequestInit,
  timeoutMs: number
) => Promise<Response>;

/**
 * Engine configuration
 */
export interface BurstEngineConfig {
  /** State containing all request configuration */
  state: ApiBurstTestState;
  /** Callback for progress updates */
  onProgress?: ProgressCallback;
  /** Custom request executor (for extension-based requests) */
  requestExecutor?: RequestExecutor;
  /** AbortController for cancellation */
  abortController: AbortController;
}

/**
 * Longest delay of a timer that the rate limiter makes up for. Browsers fire
 * timers a few milliseconds late, which would slow down high rates. Anything
 * longer (hidden tab, slow server) is not made up for, because that would send
 * a burst.
 */
const MAX_CATCH_UP_MS = 10;

/**
 * Rate limiter that spaces requests evenly, without an initial burst.
 * Waiting workers are served one after the other. No period of one second ever
 * contains more than `qps` starts (rounded up for fractional rates).
 */
class RateLimiter {
  private nextSlot = 0;
  private lastTurn: Promise<unknown> = Promise.resolve();
  private readonly recentStarts: number[] = [];
  private readonly maxPerSecond: number;
  private readonly intervalMs: number;
  private readonly endTime: number;
  private readonly signal: AbortSignal;

  constructor(qps: number, endTime: number, signal: AbortSignal) {
    this.intervalMs = 1000 / qps;
    this.maxPerSecond = Math.ceil(qps);
    this.endTime = endTime;
    this.signal = signal;
  }

  /**
   * Wait until the next request may start.
   * Returns false when the test ends or is aborted before that.
   */
  acquire(): Promise<boolean> {
    const turn = this.lastTurn.then(() => this.waitForSlot());
    this.lastTurn = turn;
    return turn;
  }

  private async waitForSlot(): Promise<boolean> {
    const secondIsFull = this.recentStarts.length === this.maxPerSecond;
    const slot = secondIsFull
      ? Math.max(this.nextSlot, this.recentStarts.shift()! + 1000)
      : this.nextSlot;
    await sleepUntil(Math.min(slot, this.endTime), this.signal);
    const now = performance.now();
    if (this.signal.aborted || now >= this.endTime) return false;
    this.nextSlot = Math.max(this.nextSlot, now - MAX_CATCH_UP_MS) + this.intervalMs;
    this.recentStarts.push(now);
    return true;
  }
}

/**
 * Sleep until a point in time (performance.now() clock) or until aborted
 */
async function sleepUntil(time: number, signal: AbortSignal): Promise<void> {
  // Timers may fire slightly early, so check the clock again after each one
  while (!signal.aborted) {
    const ms = Math.ceil(time - performance.now());
    if (ms <= 0) return;
    await new Promise<void>(resolve => {
      const finish = () => {
        clearTimeout(timeoutId);
        signal.removeEventListener('abort', finish);
        resolve();
      };
      const timeoutId = setTimeout(finish, ms);
      signal.addEventListener('abort', finish);
    });
  }
}

/**
 * Default fetch-based request executor. The timeout reaches it through options.signal.
 */
const defaultRequestExecutor: RequestExecutor = (url, options) =>
  fetch(url, {
    ...options,
    // Every request must reach the server exactly once. With the cache, Chrome repeats
    // requests whose body was cancelled and queues requests to the same URL.
    cache: 'no-store',
  });

/**
 * Build request headers from state
 */
function buildHeaders(state: ApiBurstTestState): Record<string, string> {
  const headers: Record<string, string> = {};

  // Add enabled headers from state
  state.headers
    .filter(h => h.enabled && h.key)
    .forEach(h => {
      headers[h.key] = h.value;
    });

  // Add Content-Type for body if not already set
  const methodSupportsBody = !NO_BODY_METHODS.includes(state.method);
  if (methodSupportsBody && state.body.text.trim()) {
    // Header names are case-insensitive; a second spelling would send both values
    const contentTypeKey =
      Object.keys(headers).find(key => key.toLowerCase() === 'content-type') ?? 'Content-Type';
    if (!headers[contentTypeKey]) {
      if (state.body.mode === 'json') {
        headers[contentTypeKey] = 'application/json';
      } else if (state.body.mode === 'form') {
        headers[contentTypeKey] = 'application/x-www-form-urlencoded';
      }
    }
  }

  // Add Basic Auth
  if (state.auth) {
    // btoa only accepts characters up to U+00FF, so encode the UTF-8 bytes
    const credentials = new TextEncoder().encode(`${state.auth.username}:${state.auth.password}`);
    headers['Authorization'] = `Basic ${btoa(String.fromCharCode(...credentials))}`;
  }

  return headers;
}

/**
 * Append percent-encoded parameters to the query, before any fragment
 */
export function appendQueryParams(url: string, params: Array<{ key: string; value: string }>): string {
  const [, base, fragment] = /^([^#]*)(.*)$/s.exec(url)!;
  const queryString = params
    .map(p => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
    .join('&');
  return base + (base.includes('?') ? '&' : '?') + queryString + fragment;
}

/**
 * Build URL with query parameters
 */
function buildUrl(state: ApiBurstTestState): string {
  const enabledParams = state.params.filter(p => p.enabled && p.key);
  if (enabledParams.length === 0) return state.url;

  try {
    const url = new URL(state.url);
    enabledParams.forEach(p => {
      url.searchParams.append(p.key, p.value);
    });
    return url.toString();
  } catch {
    // Fallback for invalid URLs
    return appendQueryParams(state.url, enabledParams);
  }
}

/**
 * Network timing data collected from Resource Timing API
 */
interface NetworkTimingSample {
  protocol: string | null;
  hasTimingAllowOrigin: boolean;
  networkLatencyMs: number | null;
  stalledMs: number | null;
}

/**
 * Try to get network timing from Resource Timing API
 */
function getNetworkTiming(url: string): NetworkTimingSample | null {
  if (typeof performance === 'undefined' || !performance.getEntriesByType) {
    return null;
  }

  // Get recent resource timing entries for this URL
  const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  
  // Find the most recent entry for this URL
  const entry = entries
    .filter(e => e.name === url || e.name.startsWith(url))
    .pop();
  
  if (!entry) {
    return null;
  }

  // Check if we have detailed timing (Timing-Allow-Origin was present)
  // If responseStart is 0 for cross-origin, TAO wasn't present
  const hasTimingAllowOrigin = entry.responseStart > 0 || entry.requestStart > 0;
  
  // Get protocol (h2, http/1.1, h3, etc.)
  const protocol = entry.nextHopProtocol || null;
  
  // Calculate network latency (excluding browser queuing)
  // This is requestStart to responseEnd
  let networkLatencyMs: number | null = null;
  let stalledMs: number | null = null;
  
  if (hasTimingAllowOrigin) {
    // Stalled = fetchStart to requestStart (time waiting in browser queue)
    if (entry.requestStart > 0) {
      stalledMs = entry.requestStart - entry.fetchStart;
    }
    
    // Network latency = requestStart to responseEnd (actual network time)
    if (entry.requestStart > 0 && entry.responseEnd > 0) {
      networkLatencyMs = entry.responseEnd - entry.requestStart;
    }
  }
  
  return {
    protocol,
    hasTimingAllowOrigin,
    networkLatencyMs,
    stalledMs,
  };
}

/**
 * Clear recent resource timing entries to avoid memory buildup
 */
function clearRecentResourceTimings(): void {
  if (typeof performance !== 'undefined' && performance.clearResourceTimings) {
    performance.clearResourceTimings();
  }
}

/**
 * Execute a single request and return metrics
 */
async function executeRequest(
  url: string,
  options: RequestInit,
  timeoutMs: number,
  executor: RequestExecutor,
  abortSignal: AbortSignal,
  bodyHandling: BodyHandlingMode = 'cancel'
): Promise<{
  latencyMs: number;
  status: number | null;
  errorType: keyof ErrorBreakdown | null;
  dataBytes: number;
  networkTiming: NetworkTimingSample | null;
}> {
  const startTime = performance.now();
  let status: number | null = null;
  let errorType: keyof ErrorBreakdown | null = null;
  let dataBytes = 0;
  let networkTiming: NetworkTimingSample | null = null;

  // One time limit for the whole exchange: the wait for the headers and the body
  const controller = new AbortController();
  const { signal } = controller;
  const stop = () => controller.abort();
  const timeoutId = setTimeout(
    () => controller.abort(new DOMException('Request timed out', 'TimeoutError')),
    timeoutMs
  );
  abortSignal.addEventListener('abort', stop);

  const exchange = async (): Promise<void> => {
    const response = await executor(url, { ...options, signal }, timeoutMs);

    status = response.status;

    // Check for HTTP errors
    const httpError = classifyHttpStatus(status);
    if (httpError) {
      errorType = httpError;
    }

    // Handle body based on bodyHandling mode
    switch (bodyHandling) {
      case 'cancel':
        // Cancel body stream immediately for best performance
        // This avoids downloading the response body entirely
        if (response.body) {
          try {
            await response.body.cancel();
          } catch {
            // Ignore cancel errors
          }
        }
        break;
        
      case 'stream':
        // Read body as stream but don't decode
        // This downloads the body but avoids text decoding overhead
        if (response.body) {
          try {
            const reader = response.body.getReader();
            let totalBytes = 0;
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              totalBytes += value?.length || 0;
            }
            dataBytes = totalBytes;
          } catch {
            // Stream read error, ignore size
          }
        }
        break;
        
      case 'full':
        // Read and decode full body (slowest, but gets accurate size)
        try {
          const buffer = await response.arrayBuffer();
          new TextDecoder().decode(buffer);
          // Count before decoding: invalid UTF-8 grows when it is decoded
          dataBytes = buffer.byteLength;
        } catch {
          // Body read error, ignore size
        }
        break;
    }
  };

  try {
    if (abortSignal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    // Ends with the reason of the signal, whatever error the executor makes of it
    await Promise.race([
      exchange(),
      new Promise<never>((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason));
      }),
    ]);
    // exchange() ignores a body that breaks off, but not one that was cut off here
    if (signal.aborted) throw signal.reason;

    // Try to get network timing from Resource Timing API
    networkTiming = getNetworkTiming(url);

  } catch (error) {
    const classified = classifyError(error, abortSignal.aborted);
    errorType = classified.type;
  } finally {
    clearTimeout(timeoutId);
    abortSignal.removeEventListener('abort', stop);
  }

  const latencyMs = performance.now() - startTime;

  return {
    latencyMs,
    status,
    errorType,
    dataBytes,
    networkTiming,
  };
}

// Progress update throttle interval in ms
const PROGRESS_THROTTLE_MS = 100;

/**
 * Run the burst test
 */
export async function runBurstTest(config: BurstEngineConfig): Promise<BurstTestResults> {
  const { state, onProgress, abortController } = config;
  const executor = config.requestExecutor || defaultRequestExecutor;

  // Build request configuration
  const url = buildUrl(state);
  const headers = buildHeaders(state);
  const methodSupportsBody = !NO_BODY_METHODS.includes(state.method);

  const requestOptions: RequestInit = {
    method: state.method,
    headers,
  };

  // Add body if method supports it
  if (methodSupportsBody && state.body.text.trim()) {
    requestOptions.body = state.body.text;
  }

  // Initialize metrics collectors
  const latencies: number[] = [];
  const statusCodes: Record<number, number> = {};
  const errors = createEmptyErrorBreakdown();
  const samples: RequestSample[] = [];

  let completedRequests = 0;
  let successRequests = 0;
  let failedRequests = 0;
  let totalDataBytes = 0;
  let inFlightRequests = 0;  // Track in-flight requests for effective concurrency

  // Network timing collection
  const networkTimingSamples: NetworkTimingSample[] = [];
  let detectedProtocol: string | null = null;
  let hasTimingAllowOrigin = false;

  // Completed requests per second of the test; seconds without any stay empty
  const seconds: Array<{ requests: number; errors: number; latencySumMs: number } | undefined> = [];

  // Progress throttling
  let lastProgressUpdate = 0;

  // Determine test parameters
  const isRequestsMode = state.loadMode.type === 'requests';
  const targetRequests = isRequestsMode
    ? Math.floor(Math.min(state.loadMode.n, HARD_LIMITS.MAX_TOTAL_REQUESTS))
    : Infinity;
  const maxDurationMs = Math.min(state.loadMode.durationMs, HARD_LIMITS.MAX_DURATION_MS);
  const concurrency = Math.max(
    1,
    Math.floor(Math.min(state.concurrency, getMaxConcurrency(state.useHttp2))) || 1
  );
  const timeoutMs = Math.max(
    HARD_LIMITS.MIN_TIMEOUT_MS,
    Math.min(state.timeoutMs, HARD_LIMITS.MAX_TIMEOUT_MS)
  );
  const bodyHandling = state.bodyHandling || 'cancel';

  // Clear resource timing entries before test
  clearRecentResourceTimings();

  const startTime = performance.now();
  const startTimestamp = Date.now();
  const endTime = isRequestsMode ? Infinity : startTime + maxDurationMs;

  const createRateLimiter = (): RateLimiter => new RateLimiter(
    // A missing or invalid rate must not remove the limit
    state.rateLimit.qps > 0 ? Math.min(state.rateLimit.qps, HARD_LIMITS.MAX_QPS) : 1,
    endTime,
    abortController.signal
  );
  // One limiter for all workers in global mode, one for each in perWorker mode
  const globalRateLimiter = state.rateLimit.type === 'global' ? createRateLimiter() : null;
  let reservedRequests = 0;

  // Progress update function with throttling
  const updateProgress = (force: boolean = false): void => {
    const now = performance.now();
    const elapsedMs = now - startTime;
    
    // Throttle progress updates unless forced
    if (!force && now - lastProgressUpdate < PROGRESS_THROTTLE_MS) {
      return;
    }
    lastProgressUpdate = now;

    const currentRps = calculateRps(completedRequests, elapsedMs);

    if (!onProgress) return;

    onProgress({
      completedRequests,
      totalRequests: isRequestsMode ? targetRequests : completedRequests,
      elapsedMs,
      durationMs: maxDurationMs,
      currentRps,
      isRunning: true,
      effectiveConcurrency: inFlightRequests,
    });
  };

  // Worker function for concurrent execution
  const worker = async (): Promise<void> => {
    const rateLimiter = state.rateLimit.type === 'perWorker' ? createRateLimiter() : globalRateLimiter;

    while (
      !abortController.signal.aborted &&
      reservedRequests < targetRequests &&
      performance.now() < endTime
    ) {
      // Reserve the request before waiting, so that other workers cannot take it too
      reservedRequests++;
      if (rateLimiter && !(await rateLimiter.acquire())) break;

      // Track in-flight requests
      inFlightRequests++;

      // Execute request with body handling mode
      const result = await executeRequest(
        url,
        requestOptions,
        timeoutMs,
        executor,
        abortController.signal,
        bodyHandling
      );

      inFlightRequests--;

      // Update metrics
      completedRequests++;
      latencies.push(result.latencyMs);
      totalDataBytes += result.dataBytes;

      // Collect network timing samples (limited)
      if (result.networkTiming && networkTimingSamples.length < 100) {
        networkTimingSamples.push(result.networkTiming);
        
        // Update detected protocol (first non-null wins)
        if (result.networkTiming.protocol && !detectedProtocol) {
          detectedProtocol = result.networkTiming.protocol;
        }
        
        // Update TAO status
        if (result.networkTiming.hasTimingAllowOrigin) {
          hasTimingAllowOrigin = true;
        }
      }

      if (result.status !== null) {
        statusCodes[result.status] = (statusCodes[result.status] || 0) + 1;
      }

      if (result.errorType) {
        errors[result.errorType]++;
        failedRequests++;
      } else if (result.status && result.status >= 200 && result.status < 300) {
        successRequests++;
      } else if (result.status && result.status >= 400) {
        failedRequests++;
      } else {
        successRequests++;
      }

      // Second n covers the time from just after n * 1000 ms up to (n + 1) * 1000 ms
      const secondIndex = Math.max(0, Math.ceil((performance.now() - startTime) / 1000) - 1);
      const second = (seconds[secondIndex] ??= { requests: 0, errors: 0, latencySumMs: 0 });
      second.requests++;
      second.latencySumMs += result.latencyMs;
      if (result.errorType) second.errors++;

      // Store sample (limited)
      if (samples.length < HARD_LIMITS.MAX_SAMPLES) {
        samples.push({
          latencyMs: result.latencyMs,
          status: result.status,
          errorType: result.errorType,
          timestamp: performance.now() - startTime,
        });
      }

      // Update progress (throttled)
      updateProgress();
    }
  };

  // Start concurrent workers
  const workers = Array(concurrency)
    .fill(null)
    .map(() => worker());

  // Wait for all workers to complete
  await Promise.all(workers);

  // Force final progress update
  updateProgress(true);

  const totalTimeMs = performance.now() - startTime;
  const endTimestamp = Date.now();

  // Calculate final metrics
  const latency: LatencyMetrics = calculateLatencyMetrics(latencies);
  const histogramBuckets: HistogramBucket[] = generateHistogramBuckets(latencies);
  const rps = calculateRps(completedRequests, totalTimeMs);

  // Time series of the complete seconds. The rest is too short to give a rate.
  let cumulativeErrors = 0;
  const timeSeries: TimeSeriesPoint[] = Array.from({ length: Math.floor(totalTimeMs / 1000) }, (_, i) => {
    const second = seconds[i];
    cumulativeErrors += second?.errors ?? 0;
    return {
      timestamp: (i + 1) * 1000,
      rps: second?.requests ?? 0,
      avgLatencyMs: second ? second.latencySumMs / second.requests : null,
      errorCount: cumulativeErrors,
    };
  });

  // Busiest second; runs shorter than a second only have an average
  const peakRps = seconds.reduce((peak, second) => Math.max(peak, second?.requests ?? 0), rps);

  // Calculate network timing summary
  const networkTiming: NetworkTimingInfo = calculateNetworkTimingSummary(
    networkTimingSamples,
    detectedProtocol,
    hasTimingAllowOrigin
  );

  // Clear resource timing entries after test
  clearRecentResourceTimings();

  return {
    totalRequests: completedRequests,
    successRequests,
    failedRequests,
    totalTimeMs,
    rps,
    peakRps,
    totalDataBytes,
    avgSizeBytes: completedRequests > 0 ? totalDataBytes / completedRequests : 0,
    startTime: startTimestamp,
    endTime: endTimestamp,
    latency,
    networkTiming,
    histogramBuckets,
    timeSeries,
    statusCodes,
    errors,
  };
}

/**
 * Calculate network timing summary from samples
 */
function calculateNetworkTimingSummary(
  samples: NetworkTimingSample[],
  detectedProtocol: string | null,
  hasTimingAllowOrigin: boolean
): NetworkTimingInfo {
  if (samples.length === 0) {
    return {
      protocol: detectedProtocol,
      hasTimingAllowOrigin,
      avgNetworkLatencyMs: null,
      avgStalledMs: null,
      sampleCount: 0,
    };
  }

  // Calculate average network latency from samples with valid data
  const validNetworkLatencies = samples
    .map(s => s.networkLatencyMs)
    .filter((v): v is number => v !== null);
  
  const validStalledTimes = samples
    .map(s => s.stalledMs)
    .filter((v): v is number => v !== null);

  const avgNetworkLatencyMs = validNetworkLatencies.length > 0
    ? validNetworkLatencies.reduce((a, b) => a + b, 0) / validNetworkLatencies.length
    : null;

  const avgStalledMs = validStalledTimes.length > 0
    ? validStalledTimes.reduce((a, b) => a + b, 0) / validStalledTimes.length
    : null;

  return {
    protocol: detectedProtocol,
    hasTimingAllowOrigin,
    avgNetworkLatencyMs,
    avgStalledMs,
    sampleCount: samples.length,
  };
}

