/**
 * They keep the tool from being used to attack servers and protect the memory of the
 * browser. Do not raise them or make them optional. The engine applies them again,
 * because shared or saved values bypass the form.
 */
export const HARD_LIMITS = {
  /** Browsers open at most 6 HTTP/1.1 connections to one server */
  MAX_CONCURRENCY_HTTP1: 6,
  /** HTTP/2 sends many requests through one connection */
  MAX_CONCURRENCY_HTTP2: 50,
  MAX_TOTAL_REQUESTS: 10000,
  MAX_DURATION_MS: 60000,
  MAX_QPS: 1000,
  MIN_TIMEOUT_MS: 100,
  MAX_TIMEOUT_MS: 60000,
  /** In bytes */
  MAX_BODY_SIZE: 1024 * 1024,
  MAX_HEADERS: 20,
  MAX_PARAMS: 20,
} as const;

/** Above them, the form warns */
const SOFT_LIMITS = {
  WARN_CONCURRENCY_HTTP1: 4,
  WARN_CONCURRENCY_HTTP2: 30,
  WARN_TOTAL_REQUESTS: 1000,
  WARN_DURATION_MS: 30000,
  WARN_QPS: 100,
} as const;

export const getMaxConcurrency = (useHttp2: boolean): number =>
  useHttp2
    ? HARD_LIMITS.MAX_CONCURRENCY_HTTP2
    : HARD_LIMITS.MAX_CONCURRENCY_HTTP1;

export const isHighConcurrency = (concurrency: number, useHttp2: boolean) =>
  concurrency >
  (useHttp2
    ? SOFT_LIMITS.WARN_CONCURRENCY_HTTP2
    : SOFT_LIMITS.WARN_CONCURRENCY_HTTP1);

export const isHighRequestCount = (n: number) =>
  n > SOFT_LIMITS.WARN_TOTAL_REQUESTS;

export const isLongDuration = (durationMs: number) =>
  durationMs > SOFT_LIMITS.WARN_DURATION_MS;

export const isHighRate = (qps: number) => qps > SOFT_LIMITS.WARN_QPS;
