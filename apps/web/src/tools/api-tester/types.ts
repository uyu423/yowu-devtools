/**
 * API Tester Tool - Types
 */

import type { HttpFailure } from '@/lib/http';
import type {
  EditableRequest,
  HttpMethod,
  KeyValueItem,
  RequestBody,
} from '@/lib/http/editableRequest';

export type {
  FormDataItem,
  HttpMethod,
  KeyValueItem,
  RequestBody,
} from '@/lib/http/editableRequest';

export type BodyKind = RequestBody['kind'];

export interface ApiTesterState extends EditableRequest {
  // Options
  timeoutMs: number;
  credentials: 'omit' | 'same-origin' | 'include';
  /** Include browser cookies in extension mode requests */
  includeCookies: boolean;

  // Mode
  selectedMode: 'direct' | 'extension';

  // UI state (excluded from share)
  activeTab: 'params' | 'headers' | 'body';
  responseTab: 'body' | 'headers';
}

export interface ResponseData {
  id: string;
  ok: boolean;
  status?: number;
  statusText?: string;
  headers?: Record<string, string>;
  body?: {
    kind: 'text' | 'base64';
    data: string;
  };
  timingMs?: number;
  error?: HttpFailure;
  method?: 'cors' | 'no-cors' | 'extension';
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  name?: string;
  request: {
    method: HttpMethod;
    url: string;
    headers: KeyValueItem[];
    body: RequestBody;
  };
  response?: {
    status?: number;
    statusText?: string;
    timingMs?: number;
  };
}

// Re-export ExtensionStatus from shared lib
export type { ExtensionStatus } from '@/lib/extension';

// HTTP Methods that support request body
export const BODY_SUPPORTED_METHODS: HttpMethod[] = ['POST', 'PUT', 'PATCH', 'DELETE'];

// Status code colors
export const getStatusColor = (status?: number): string => {
  if (!status) return 'text-gray-500';
  if (status >= 200 && status < 300) return 'text-emerald-600 dark:text-emerald-400';
  if (status >= 300 && status < 400) return 'text-blue-600 dark:text-blue-400';
  if (status >= 400 && status < 500) return 'text-orange-600 dark:text-orange-400';
  if (status >= 500) return 'text-red-600 dark:text-red-400';
  return 'text-gray-500';
};

import { getReasonPhrase } from 'http-status-codes';

/**
 * Get status text for HTTP status code
 * Falls back to provided statusText or library lookup if empty (HTTP/2 doesn't include status text)
 */
export const getStatusText = (status?: number, statusText?: string): string => {
  if (statusText && statusText.trim()) return statusText;
  if (status) {
    try {
      return getReasonPhrase(status);
    } catch {
      // Unknown status code
      return '';
    }
  }
  return '';
};

// Format bytes to human readable
export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

