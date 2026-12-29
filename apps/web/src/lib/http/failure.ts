import { ERROR_CODES } from '@yowu-devtools/shared';

export const FAILURE_CODES = {
  TIMEOUT: ERROR_CODES.TIMEOUT,
  CANCELLED: ERROR_CODES.CANCELLED,
  NETWORK_ERROR: ERROR_CODES.NETWORK_ERROR,
  PERMISSION_DENIED: ERROR_CODES.PERMISSION_DENIED,
  /** The browser hides the reason, but it probably blocked a cross-origin request */
  CORS_ERROR: 'CORS_ERROR',
  EXTENSION_ERROR: 'EXTENSION_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const;

/** Failed request whose reason is known by its code */
export class HttpError extends Error {
  readonly code: string;
  readonly details?: string;

  constructor(code: string, message: string, details?: string) {
    super(message);
    this.name = 'HttpError';
    this.code = code;
    this.details = details;
  }
}

const isCrossOrigin = (url: string): boolean => {
  try {
    return new URL(url, window.location.href).origin !== window.location.origin;
  } catch {
    return false;
  }
};

/** False if fetch rejects the request itself, such as for a header name with a space */
const isValidRequest = (url: string, { method, headers }: RequestInit): boolean => {
  try {
    new Request(new URL(url, window.location.href), { method, headers });
    return true;
  } catch {
    return false;
  }
};

/**
 * Why fetch rejected. The browsers use different messages, but all throw a
 * TypeError and hide that CORS was the reason, so exclude the other reasons.
 */
export const getFetchFailureCode = (
  error: unknown,
  url: string,
  options: RequestInit = {}
): string => {
  if (!(error instanceof Error)) return FAILURE_CODES.UNKNOWN_ERROR;
  return error instanceof TypeError &&
    navigator.onLine !== false &&
    isCrossOrigin(url) &&
    isValidRequest(url, options)
    ? FAILURE_CODES.CORS_ERROR
    : FAILURE_CODES.NETWORK_ERROR;
};
