/**
 * API Tester - Utility Functions
 */

import { formatJson as formatExactJson } from '@/tools/json/formatJson';
import type { ApiTesterState, KeyValueItem, RequestBody, HttpMethod } from '../types';

/**
 * Generate a unique ID
 */
export const generateId = (): string => {
  return crypto.randomUUID();
};

/**
 * Create a new empty key-value item
 */
export const createKeyValueItem = (key = '', value = '', enabled = true): KeyValueItem => ({
  id: generateId(),
  key,
  value,
  enabled,
});

/**
 * Read `localhost:3000/api` as host and port. The URL parser would take
 * `localhost:` for the scheme.
 */
const addMissingScheme = (url: string): string =>
  /^\s*[^\s/?#:@]+:\d+(?:[/?#]|\s*$)/.test(url) ? `http://${url.trim()}` : url;

/**
 * Parse URL and extract query parameters
 */
export const parseUrlParams = (url: string): KeyValueItem[] => {
  try {
    const urlObj = new URL(addMissingScheme(url));
    const params: KeyValueItem[] = [];
    urlObj.searchParams.forEach((value, key) => {
      params.push(createKeyValueItem(key, value, true));
    });
    return params;
  } catch {
    return [];
  }
};

/**
 * Build URL with query parameters
 */
export const buildUrlWithParams = (baseUrl: string, params: KeyValueItem[]): string => {
  try {
    const url = new URL(addMissingScheme(baseUrl));
    // Clear existing params
    url.search = '';
    // Add enabled params
    params.filter(p => p.enabled && p.key).forEach(p => {
      url.searchParams.append(p.key, p.value);
    });
    return url.toString();
  } catch {
    // If URL is invalid, just return as-is
    return baseUrl;
  }
};

/**
 * Get base URL without query parameters
 */
export const getBaseUrl = (url: string): string => {
  try {
    const urlObj = new URL(addMissingScheme(url));
    return `${urlObj.protocol}//${urlObj.host}${urlObj.pathname}`;
  } catch {
    return url.split('?')[0];
  }
};

/**
 * Move the query of the URL into the parameter list
 * - The list was filled from the URL when the URL was entered, so its rows
 *   (edited or disabled) take precedence over the query for the same key
 * - Keys that are missing in the list are added with all their values
 */
export const sanitizeUrlAndParams = (
  url: string,
  existingParams: KeyValueItem[]
): { sanitizedUrl: string; mergedParams: KeyValueItem[] } => {
  const fullUrl = addMissingScheme(url);
  const listedKeys = new Set(existingParams.map((param) => param.key));
  const urlParams = parseUrlParams(fullUrl);

  // No query, or not a URL
  if (urlParams.length === 0) {
    return { sanitizedUrl: fullUrl, mergedParams: existingParams };
  }

  return {
    sanitizedUrl: getBaseUrl(fullUrl),
    mergedParams: [
      ...existingParams,
      ...urlParams.filter((param) => !listedKeys.has(param.key)),
    ],
  };
};

/**
 * Return the request with its query only in queryParams, not in the URL
 */
export const moveQueryToParams = (state: ApiTesterState): ApiTesterState => {
  const { sanitizedUrl, mergedParams } = sanitizeUrlAndParams(
    state.url,
    state.queryParams
  );
  return { ...state, url: sanitizedUrl, queryParams: mergedParams };
};

/**
 * Correct a Content-Type that contradicts the body, such as the default JSON one
 * - multipart: removed, because only the sender knows the boundary
 * - urlencoded: JSON is replaced by the form type
 */
export const headersForBody = (
  headers: KeyValueItem[],
  body: RequestBody
): KeyValueItem[] => {
  const isContentType = (header: KeyValueItem) =>
    header.key.trim().toLowerCase() === 'content-type';

  switch (body.kind) {
    case 'multipart':
      return headers.filter((header) => !isContentType(header));
    case 'urlencoded':
      return headers.map((header) =>
        isContentType(header) && /^\s*application\/json\b/i.test(header.value)
          ? { ...header, value: 'application/x-www-form-urlencoded' }
          : header
      );
    default:
      return headers;
  }
};

/**
 * Headers that name the type of the body even when the user did not, as with
 * requests from cURL commands. Receivers that only get the text of the body
 * would label it differently.
 */
export const headersWithContentType = (
  headers: KeyValueItem[],
  body: RequestBody
): KeyValueItem[] => {
  const corrected = headersForBody(headers, body);
  const contentType = getContentTypeForBody(body);
  const isSet = corrected.some(
    (header) => header.enabled && header.key.trim().toLowerCase() === 'content-type'
  );
  return contentType && !isSet
    ? [...corrected, createKeyValueItem('Content-Type', contentType)]
    : corrected;
};

/**
 * Convert state to cURL command
 */
export const toCurlCommand = (state: ApiTesterState, platform: 'unix' | 'windows' = 'unix'): string => {
  const quote = platform === 'windows' ? '"' : "'";
  const escape = (s: string) => {
    if (platform === 'windows') {
      return s.replace(/"/g, '\\"');
    }
    return s.replace(/'/g, "'\\''");
  };
  
  const lines: string[] = [];
  
  // Build URL with query params
  const fullUrl = buildUrlWithParams(getBaseUrl(state.url), state.queryParams);
  
  // Method
  lines.push(`curl -X ${state.method} ${quote}${escape(fullUrl)}${quote}`);
  
  // Headers
  headersForBody(state.headers, state.body)
    .filter(h => h.enabled && h.key)
    .forEach(h => {
      // Handle sensitive headers
      if (h.key.toLowerCase() === 'cookie') {
        lines.push(`  -H ${quote}${escape(h.key)}: <your cookies>${quote}`);
      } else {
        lines.push(`  -H ${quote}${escape(h.key)}: ${escape(h.value)}${quote}`);
      }
    });
  
  // Body
  if (state.body.kind !== 'none') {
    switch (state.body.kind) {
      case 'text':
      case 'json':
        if (state.body.text) {
          lines.push(`  -d ${quote}${escape(state.body.text)}${quote}`);
        }
        break;
      case 'urlencoded':
        state.body.items.filter(i => i.enabled && i.key).forEach(i => {
          lines.push(`  --data-urlencode ${quote}${escape(i.key)}=${escape(i.value)}${quote}`);
        });
        break;
      case 'multipart':
        state.body.items.forEach(i => {
          if (i.type === 'text') {
            lines.push(`  -F ${quote}${escape(i.key)}=${escape(i.textValue || '')}${quote}`);
          } else {
            lines.push(`  -F ${quote}${escape(i.key)}=@${escape(i.fileName || 'file')}${quote}`);
          }
        });
        break;
    }
  }
  
  // Options
  if (!state.followRedirects) {
    // curl follows redirects with -L, so omit it for no-follow
  } else {
    lines.push('  -L');
  }
  
  const separator = platform === 'windows' ? ' ^\n' : ' \\\n';
  return lines.join(separator);
};

/**
 * Check if method supports body
 */
export const methodSupportsBody = (method: HttpMethod): boolean => {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
};

/**
 * Get Content-Type header from body type
 */
export const getContentTypeForBody = (body: RequestBody): string | null => {
  switch (body.kind) {
    case 'json':
      return 'application/json';
    case 'text':
      return 'text/plain';
    case 'urlencoded':
      return 'application/x-www-form-urlencoded';
    case 'multipart':
      return null; // Browser sets this automatically with boundary
    default:
      return null;
  }
};

/**
 * Validate JSON string
 */
export const validateJson = (text: string): { valid: boolean; error?: string } => {
  if (!text.trim()) {
    return { valid: true };
  }
  try {
    JSON.parse(text);
    return { valid: true };
  } catch (e) {
    return {
      valid: false,
      error: e instanceof Error ? e.message : 'Invalid JSON',
    };
  }
};

/**
 * Format JSON string with indentation. The result is sent, so all numbers keep their digits.
 */
export const formatJson = (text: string, indent: 2 | 4 = 2): string => {
  try {
    return formatExactJson({ input: text, indent, sortKeys: false }).formatted;
  } catch {
    return text;
  }
};

/**
 * Minify JSON string, also without changing numbers
 */
export const minifyJson = (text: string): string => {
  try {
    return formatExactJson({ input: text, indent: 2, sortKeys: false }).minified;
  } catch {
    return text;
  }
};

/**
 * Decode base64 to bytes
 */
export const base64ToBytes = (base64: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

/**
 * Parse response body based on content type
 *
 * For JSON, data is the formatted text: a parsed value would lose digits of large numbers.
 */
export const parseResponseBody = (
  body: { kind: 'text' | 'base64'; data: string } | undefined,
  contentType?: string
): { type: 'json' | 'yaml' | 'text' | 'image' | 'binary'; data: string } => {
  const formatBody = (input: string) =>
    formatExactJson({ input, indent: 2, sortKeys: false }).formatted;

  // An empty body has no type, even when it was read as binary data
  if (!body?.data) {
    return { type: 'text', data: '' };
  }

  if (body.kind === 'base64') {
    // Check if it's an image
    if (contentType?.startsWith('image/')) {
      return { type: 'image', data: `data:${contentType};base64,${body.data}` };
    }
    return { type: 'binary', data: body.data };
  }

  // Text response
  const lowerContentType = contentType?.toLowerCase() || '';
  
  // Check for JSON
  if (lowerContentType.includes('json')) {
    try {
      return { type: 'json', data: formatBody(body.data) };
    } catch {
      return { type: 'text', data: body.data };
    }
  }

  // Check for YAML
  if (lowerContentType.includes('yaml') || lowerContentType.includes('yml')) {
    return { type: 'yaml', data: body.data };
  }

  // Try to detect JSON/YAML from content
  if (body.data.trim()) {
    // Try JSON first
    if (body.data.trim().startsWith('{') || body.data.trim().startsWith('[')) {
      try {
        return { type: 'json', data: formatBody(body.data) };
      } catch {
        // Not JSON, continue
      }
    }
    
    // Try YAML detection (basic heuristics)
    // YAML often starts with key-value pairs or list items
    const trimmed = body.data.trim();
    if (
      trimmed.includes(':') &&
      (trimmed.includes('\n') || trimmed.split(':').length > 1) &&
      !trimmed.startsWith('{') &&
      !trimmed.startsWith('[')
    ) {
      // Could be YAML, but we'll return as text and let the user decide
      // The UI will show a button if content-type suggests YAML
    }
  }

  return { type: 'text', data: body.data };
};

/**
 * Check if a header is sensitive
 */
export const isSensitiveHeader = (key: string): boolean => {
  const sensitive = ['authorization', 'cookie', 'x-api-key', 'api-key', 'x-auth-token'];
  return sensitive.includes(key.toLowerCase());
};

/**
 * Filter sensitive headers for sharing
 */
export const filterSensitiveHeaders = (
  headers: KeyValueItem[],
  includeAuth = false,
  includeCookie = false
): KeyValueItem[] => {
  return headers.filter(h => {
    const key = h.key.toLowerCase();
    if (key === 'authorization' && !includeAuth) return false;
    if (key === 'cookie' && !includeCookie) return false;
    if (key.includes('api-key') && !includeAuth) return false;
    return true;
  });
};

