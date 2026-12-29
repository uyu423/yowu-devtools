/**
 * Error classification utilities for API Burst Test
 */

import { FAILURE_CODES, HttpError, getFetchFailureCode } from '@/lib/http';
import type { ErrorBreakdown } from '../types';

/**
 * Error types that can occur during HTTP requests
 */
export type BurstErrorType = keyof ErrorBreakdown;

/** Failures with another code, such as a missing permission, count as network errors */
const TYPES_BY_CODE: Record<string, BurstErrorType> = {
  [FAILURE_CODES.TIMEOUT]: 'timeout',
  [FAILURE_CODES.CANCELLED]: 'aborted',
  [FAILURE_CODES.CORS_ERROR]: 'cors',
};

/**
 * Classify what a request to the URL failed with
 */
export function classifyError(
  error: unknown,
  url: string,
  options: RequestInit = {}
): BurstErrorType {
  if (error instanceof DOMException) {
    if (error.name === 'AbortError') return 'aborted';
    if (error.name === 'TimeoutError') return 'timeout';
  }
  const code = error instanceof HttpError ? error.code : getFetchFailureCode(error, url, options);
  return TYPES_BY_CODE[code] ?? 'network';
}

/**
 * Classify HTTP status code into error category
 */
export function classifyHttpStatus(status: number): BurstErrorType | null {
  if (status >= 400 && status < 500) {
    return 'http4xx';
  }
  if (status >= 500) {
    return 'http5xx';
  }
  return null;
}

/**
 * Create an empty error breakdown object
 */
export function createEmptyErrorBreakdown(): ErrorBreakdown {
  return {
    timeout: 0,
    cors: 0,
    network: 0,
    aborted: 0,
    http4xx: 0,
    http5xx: 0,
  };
}
