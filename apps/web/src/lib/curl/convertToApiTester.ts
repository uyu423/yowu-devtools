/**
 * Convert cURL parse result to API Tester state
 */

import { HTTP_METHODS } from './parseCurl';
import type { CurlParseResult } from './types';
import type { ApiTesterState } from '@/tools/api-tester/types';
import { createKeyValueItem } from '@/tools/api-tester/utils';
import { isRecord, safeSessionStorage } from '../safeStorage';
import { SESSION_KEYS } from '../storageKeys';

/**
 * Convert CurlParseResult to API Tester state
 */
export function convertToApiTesterState(result: CurlParseResult): Partial<ApiTesterState> {
  const { request } = result;

  const state: Partial<ApiTesterState> = {
    // API Tester cannot select custom methods; parseCurl warns about them
    method: HTTP_METHODS.includes(request.method)
      ? (request.method as ApiTesterState['method'])
      : 'GET',
    // curl assumes http for "example.com/x"; a browser would take it for a path
    // of this site
    url:
      request.url && !/^[a-z][a-z\d+.-]*:\/\//i.test(request.url)
        ? `http://${request.url}`
        : request.url,
    queryParams: request.query.map((q) => createKeyValueItem(q.key, q.value, q.enabled)),
    headers: request.headers
      // The boundary in this header would not match the new body
      .filter(
        (h) =>
          request.body?.kind !== 'multipart' ||
          h.key.toLowerCase() !== 'content-type'
      )
      .map((h) => createKeyValueItem(h.key, h.value, h.enabled)),
    followRedirects: request.options.followRedirects ?? true,
  };

  // Cookies from a Cookie header are among the headers already
  if (request.cookies?.source === 'cookie-flag') {
    const cookieHeader = request.cookies.items
      .map((item) => `${item.key}=${item.value}`)
      .join('; ');
    state.headers = [
      ...(state.headers || []),
      createKeyValueItem('Cookie', cookieHeader, true),
    ];
  }

  // Convert body
  if (request.body) {
    switch (request.body.kind) {
      case 'none':
        state.body = { kind: 'none' };
        break;
      case 'text':
        state.body = { kind: 'text', text: request.body.text || '' };
        break;
      case 'json':
        state.body = { kind: 'json', text: request.body.text || '' };
        break;
      case 'urlencoded':
        state.body = {
          kind: 'urlencoded',
          items: (request.body.urlencodedItems || []).map((item) =>
            createKeyValueItem(item.key, item.value, true)
          ),
        };
        break;
      case 'multipart': {
        // Only include text fields (files are not supported)
        const textItems = (request.body.multipartItems || []).filter(
          (item) => item.kind === 'field'
        );
        if (textItems.length > 0) {
          state.body = {
            kind: 'multipart',
            items: textItems.map((item) => ({
              id: crypto.randomUUID(),
              key: item.key,
              type: 'text' as const,
              textValue: item.value,
            })),
          };
        } else {
          state.body = { kind: 'none' };
        }
        break;
      }
    }
  } else {
    state.body = { kind: 'none' };
  }

  return state;
}

/**
 * Store cURL parse result for API Tester. In memory if the storage is blocked:
 * the user goes there without loading the page again.
 */
export function storeForApiTester(result: CurlParseResult): void {
  safeSessionStorage.write(
    SESSION_KEYS.apiTester.fromCurl,
    JSON.stringify(convertToApiTesterState(result)),
    { isSilent: true }
  );
}

/**
 * Get stored API Tester state
 */
export function getStoredApiTesterState(): Partial<ApiTesterState> | null {
  return safeSessionStorage.readJson(SESSION_KEYS.apiTester.fromCurl, (data) =>
    isRecord(data) ? (data as Partial<ApiTesterState>) : null
  );
}

/**
 * Clear stored API Tester state
 */
export function clearStoredApiTesterState(): void {
  safeSessionStorage.remove(SESSION_KEYS.apiTester.fromCurl);
}
