import type { RequestBody, ResponseSpec } from '@yowu-devtools/shared';

export interface HttpRequest {
  method: string;
  /** Full URL with its query */
  url: string;
  headers: { key: string; value: string; enabled: boolean }[];
  /** `none` for methods without a body */
  body: RequestBody;
  timeoutMs: number;
  redirect?: 'follow' | 'manual';
  /** Cookies of a direct request; the default of the browser if left out */
  credentials?: RequestCredentials;
  /** Cookies of a request through the extension */
  includeCookies?: boolean;
}

export interface HttpFailure {
  /** One of FAILURE_CODES, or a code of the extension. Decide by this, never by the message. */
  code: string;
  /** Technical message in English, not translated */
  message: string;
  /** Technical information for a bug report; can contain the URL */
  details?: string;
  /** Time limit that was exceeded */
  timeoutMs?: number;
  /** Origin the extension may not use */
  origin?: string;
}

/** Answer of the server or the reason why there is none. Has a status only in the first case. */
export interface HttpResult extends Omit<ResponseSpec, 'id' | 'error'> {
  error?: HttpFailure;
}
