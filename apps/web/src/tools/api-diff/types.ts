export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface KeyValuePair {
  id: string;
  key: string;
  value: string;
}

export interface DomainPreset {
  id: string;
  title: string;
  domain: string;
}

export interface ResponseError {
  code:
    | 'CORS_ERROR'
    | 'TIMEOUT'
    | 'CANCELLED'
    | 'NETWORK_ERROR'
    | 'PERMISSION_DENIED'
    | 'UNKNOWN';
  /** Technical message of the browser or the extension, not translated */
  message?: string;
  /** Origin the permission is missing for */
  origin?: string;
}

export interface ResponseSide {
  ok: boolean;
  status: number | null;
  elapsedMs: number | null;
  sizeBytes: number | null;
  headers: Record<string, string>;
  rawBody: string | null;
  error?: ResponseError;
  /** How the request was sent */
  method?: 'direct' | 'extension';
}

export interface HistoryItem {
  id: string;
  ts: number;
  name: string;
  /** Compressed request */
  share: string;
}

export type ResponseTab = 'body' | 'headers' | 'raw' | 'curl';

export interface ApiDiffState {
  method: HttpMethod;
  path: string;
  params: KeyValuePair[];
  headers: KeyValuePair[];
  body: string;
  domainA: string;
  domainB: string;
  /** Applies only to requests through the extension */
  includeCookies: boolean;

  // Not shared
  activeTabA: ResponseTab;
  activeTabB: ResponseTab;
}
