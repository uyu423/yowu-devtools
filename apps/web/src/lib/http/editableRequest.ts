/** A request as the user edits it, with rows that can be switched off */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export const HTTP_METHODS: readonly HttpMethod[] = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS',
];

export const canHaveBody = (method: HttpMethod): boolean =>
  ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

export interface KeyValueItem {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface FormDataItem {
  id: string;
  key: string;
  type: 'text' | 'file';
  textValue?: string;
  fileName?: string;
  /** Base64 */
  fileData?: string;
  mimeType?: string;
}

export type RequestBody =
  | { kind: 'none' }
  | { kind: 'text'; text: string }
  | { kind: 'json'; text: string }
  | { kind: 'urlencoded'; items: KeyValueItem[] }
  | { kind: 'multipart'; items: FormDataItem[] };

export interface EditableRequest {
  method: HttpMethod;
  url: string;
  queryParams: KeyValueItem[];
  headers: KeyValueItem[];
  body: RequestBody;
  followRedirects: boolean;
}

export const createKeyValueItem = (key = '', value = '', enabled = true): KeyValueItem => ({
  id: crypto.randomUUID(),
  key,
  value,
  enabled,
});

/** Suggestions for the name of a header */
export const COMMON_HEADERS = [
  'Accept',
  'Accept-Encoding',
  'Accept-Language',
  'Authorization',
  'Cache-Control',
  'Content-Type',
  'Cookie',
  'Origin',
  'Referer',
  'User-Agent',
  'X-API-Key',
  'X-Requested-With',
];

/** Suggestions for the value of a header */
export const COMMON_CONTENT_TYPES = [
  'application/json',
  'application/x-www-form-urlencoded',
  'multipart/form-data',
  'text/plain',
  'text/html',
  'text/xml',
  'application/xml',
];
