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
