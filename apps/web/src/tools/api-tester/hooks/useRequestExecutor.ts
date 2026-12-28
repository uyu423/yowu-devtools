/**
 * useRequestExecutor - Hook for executing API requests
 * Implements CORS bypass strategy: direct fetch → extension
 */

import { useState, useCallback, useRef } from 'react';
import type { ApiTesterState, ResponseData } from '../types';
import {
  base64ToBytes,
  buildUrlWithParams,
  getBaseUrl,
  getContentTypeForBody,
  generateId,
  headersForBody,
} from '../utils';
import { useAbortOnLeave } from '@/hooks/useAbortOnLeave';
import { untilAborted, useExtension } from '@/hooks/useExtension';
import { isTextContentType, type RequestSpec } from '@yowu-devtools/shared';

interface UseRequestExecutorReturn {
  /** Current response data */
  response: ResponseData | null;
  /** Whether a request is in progress */
  isLoading: boolean;
  /** Execute a request */
  executeRequest: (state: ApiTesterState) => Promise<ResponseData>;
  /** Cancel current request */
  cancelRequest: () => void;
  /** Clear response */
  clearResponse: () => void;
  /** Extension status */
  extensionStatus: ReturnType<typeof useExtension>['status'];
  /** Check extension connection */
  checkExtension: () => Promise<boolean>;
}

/**
 * Build fetch options from state
 */
const buildFetchOptions = (state: ApiTesterState): RequestInit => {
  const options: RequestInit = {
    method: state.method,
    headers: {},
    credentials: state.credentials,
    redirect: state.followRedirects ? 'follow' : 'manual',
  };

  // Add headers
  const headers: Record<string, string> = {};
  headersForBody(state.headers, state.body)
    .filter((h) => h.enabled && h.key)
    .forEach((h) => {
      headers[h.key] = h.value;
    });

  // Add Content-Type if not present and body needs it
  const contentType = getContentTypeForBody(state.body);
  if (contentType && !Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) {
    headers['Content-Type'] = contentType;
  }

  options.headers = headers;

  // Add body for methods that support it
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(state.method) && state.body.kind !== 'none') {
    switch (state.body.kind) {
      case 'text':
      case 'json':
        options.body = state.body.text;
        break;
      case 'urlencoded':
        options.body = new URLSearchParams(
          state.body.items.filter((i) => i.enabled && i.key).map((i) => [i.key, i.value])
        );
        break;
      case 'multipart': {
        const formData = new FormData();
        state.body.items.forEach((item) => {
          if (item.type === 'text') {
            formData.append(item.key, item.textValue || '');
          } else if (item.fileData && item.fileName) {
            // Convert base64 to Blob
            const blob = new Blob([base64ToBytes(item.fileData)], { type: item.mimeType || 'application/octet-stream' });
            formData.append(item.key, blob, item.fileName);
          }
        });
        // headersForBody left out Content-Type, the browser sets it with boundary
        options.body = formData;
        break;
      }
    }
  }

  return options;
};

/**
 * Convert state to RequestSpec for extension
 */
const buildRequestSpec = (state: ApiTesterState): RequestSpec => {
  const fullUrl = buildUrlWithParams(getBaseUrl(state.url), state.queryParams);

  return {
    id: generateId(),
    method: state.method,
    url: fullUrl,
    headers: headersForBody(state.headers, state.body).map((h) => ({
      key: h.key,
      value: h.value,
      enabled: h.enabled,
    })),
    // Extensions before 1.1.0 also send disabled rows, so leave them out here
    body:
      state.body.kind === 'urlencoded'
        ? { ...state.body, items: state.body.items.filter((i) => i.enabled && i.key) }
        : state.body,
    options: {
      timeoutMs: state.timeoutMs,
      redirect: state.followRedirects ? 'follow' : 'manual',
      credentials: state.credentials === 'same-origin' ? 'omit' : state.credentials,
      includeCookies: state.includeCookies,
    },
  };
};

/**
 * The extension returns some text types, such as YAML, as binary data
 */
const decodeTextBody = ({
  body,
  headers,
}: Pick<ResponseData, 'body' | 'headers'>): ResponseData['body'] =>
  body?.kind === 'base64' && isTextContentType(headers?.['content-type'] ?? '')
    ? { kind: 'text', data: new TextDecoder().decode(base64ToBytes(body.data)) }
    : body;

export const useRequestExecutor = (): UseRequestExecutorReturn => {
  const [response, setResponse] = useState<ResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  useAbortOnLeave(abortControllerRef);

  const {
    status: extensionStatus,
    executeRequest: executeViaExtension,
    checkConnection: checkExtension,
    checkPermission,
    requestPermission,
  } = useExtension({ autoCheck: true });

  /**
   * Execute request via direct fetch
   */
  const executeDirectFetch = useCallback(
    async (
      state: ApiTesterState,
      controller: AbortController
    ): Promise<ResponseData> => {
      const requestId = generateId();
      const startTime = performance.now();

      // Build URL with query params
      const fullUrl = buildUrlWithParams(getBaseUrl(state.url), state.queryParams);

      let timedOut = false;
      const timeoutId = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, state.timeoutMs);

      try {
        const options = buildFetchOptions(state);
        options.signal = controller.signal;

        const res = await fetch(fullUrl, options);
        clearTimeout(timeoutId);

        const timingMs = Math.round(performance.now() - startTime);

        // Extract headers
        const headers: Record<string, string> = {};
        res.headers.forEach((value, key) => {
          headers[key] = value;
        });

        // Get body as text or base64
        const contentType = res.headers.get('content-type') || '';
        let body: ResponseData['body'];

        if (isTextContentType(contentType)) {
          const text = await res.text();
          body = { kind: 'text', data: text };
        } else {
          // Binary data
          const arrayBuffer = await res.arrayBuffer();
          const bytes = new Uint8Array(arrayBuffer);
          let binary = '';
          for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          body = { kind: 'base64', data: btoa(binary) };
        }

        return {
          id: requestId,
          ok: res.ok,
          status: res.status,
          statusText: res.statusText,
          headers,
          body,
          timingMs,
          method: 'cors',
        };
      } catch (err) {
        clearTimeout(timeoutId);
        const timingMs = Math.round(performance.now() - startTime);

        if (err instanceof Error) {
          if (err.name === 'AbortError') {
            return {
              id: requestId,
              ok: false,
              timingMs,
              method: 'cors',
              error: timedOut
                ? {
                    code: 'TIMEOUT',
                    message: `Request timeout after ${state.timeoutMs}ms`,
                  }
                : { code: 'CANCELLED', message: 'Request cancelled' },
            };
          }

          // Check if it's likely a CORS error
          if (err.message === 'Failed to fetch' || err.message.includes('NetworkError')) {
            return {
              id: requestId,
              ok: false,
              timingMs,
              method: 'cors',
              error: {
                code: 'CORS_ERROR',
                message:
                  'Request failed. This may be due to CORS restrictions. Try using Extension mode.',
              },
            };
          }

          return {
            id: requestId,
            ok: false,
            timingMs,
            method: 'cors',
            error: {
              code: 'NETWORK_ERROR',
              message: err.message,
            },
          };
        }

        return {
          id: requestId,
          ok: false,
          timingMs,
          method: 'cors',
          error: {
            code: 'UNKNOWN_ERROR',
            message: 'An unknown error occurred',
          },
        };
      }
    },
    []
  );

  /**
   * Execute request via extension
   */
  const executeExtensionFetch = useCallback(
    async (state: ApiTesterState, signal: AbortSignal): Promise<ResponseData> => {
      console.log('[executeExtensionFetch] Starting extension fetch...');
      const requestId = generateId();
      const startTime = performance.now();

      try {
        // Get target origin
        const url = new URL(buildUrlWithParams(getBaseUrl(state.url), state.queryParams));
        const targetOrigin = url.origin;
        console.log('[executeExtensionFetch] Target origin:', targetOrigin);

        // Check permission
        console.log('[executeExtensionFetch] Checking permission...');
        const hasPermission = await untilAborted(checkPermission(targetOrigin), signal);
        console.log('[executeExtensionFetch] Has permission:', hasPermission);

        if (!hasPermission) {
          // Request permission
          console.log('[executeExtensionFetch] Requesting permission...');
          const granted = await untilAborted(requestPermission(targetOrigin), signal);
          console.log('[executeExtensionFetch] Permission granted:', granted);

          if (!granted) {
            console.log('[executeExtensionFetch] Permission denied, returning error');
            return {
              id: requestId,
              ok: false,
              timingMs: Math.round(performance.now() - startTime),
              method: 'extension',
              error: {
                code: 'PERMISSION_DENIED',
                message: `Permission denied for ${targetOrigin}. Please grant permission and try again.`,
              },
            };
          }
        }

        // Execute request
        console.log('[executeExtensionFetch] Building request spec...');
        const spec = buildRequestSpec(state);
        console.log('[executeExtensionFetch] Request spec:', spec);
        
        console.log('[executeExtensionFetch] Executing via extension...');
        const result = await executeViaExtension(spec, signal);
        console.log('[executeExtensionFetch] Extension result:', result);

        return {
          ...result,
          body: decodeTextBody(result),
          method: 'extension',
        };
      } catch (err) {
        if (signal.aborted) {
          return {
            id: requestId,
            ok: false,
            timingMs: Math.round(performance.now() - startTime),
            method: 'extension',
            error: { code: 'CANCELLED', message: 'Request cancelled' },
          };
        }
        console.error('[executeExtensionFetch] Error:', err);
        const errorMessage = err instanceof Error ? err.message : 'Extension request failed';
        const errorCode = (err as { code?: string })?.code || 'EXTENSION_ERROR';
        const errorDetails = (err as { details?: string })?.details;
        const errorStack = err instanceof Error ? err.stack : undefined;
        
        // Build detailed error information
        const detailParts = [
          errorDetails || `Error: ${errorMessage}`,
          errorStack && !errorDetails ? `\nStack Trace:\n${errorStack}` : '',
          `\n--- Request Info ---`,
          `URL: ${buildUrlWithParams(getBaseUrl(state.url), state.queryParams)}`,
          `Method: ${state.method}`,
          `Include Cookies: ${state.includeCookies}`,
          `Headers: ${state.headers.filter(h => h.enabled && h.key).map(h => `${h.key}: ${h.value}`).join(', ') || '(none)'}`,
        ].filter(Boolean).join('\n');
        
        return {
          id: requestId,
          ok: false,
          timingMs: Math.round(performance.now() - startTime),
          method: 'extension',
          error: {
            code: errorCode,
            message: errorMessage,
            details: detailParts,
          },
        };
      }
    },
    [executeViaExtension, checkPermission, requestPermission]
  );

  /**
   * Execute request based on selected mode
   */
  const executeRequest = useCallback(
    async (state: ApiTesterState): Promise<ResponseData> => {
      console.log('[useRequestExecutor] executeRequest called with mode:', state.selectedMode);
      setIsLoading(true);
      setResponse(null);
      const controller = new AbortController();
      abortControllerRef.current = controller;
      // A cancelled request can end after the next one has started
      const isCurrent = () => abortControllerRef.current === controller;

      try {
        let result: ResponseData;

        if (state.selectedMode === 'extension') {
          console.log('[useRequestExecutor] Using extension mode');
          result = await executeExtensionFetch(state, controller.signal);
        } else {
          console.log('[useRequestExecutor] Using direct mode');
          result = await executeDirectFetch(state, controller);
        }

        console.log('[useRequestExecutor] Result:', result);
        if (isCurrent()) setResponse(result);
        return result;
      } catch (err) {
        console.error('[useRequestExecutor] Error:', err);
        throw err;
      } finally {
        if (isCurrent()) {
          setIsLoading(false);
          abortControllerRef.current = null;
        }
      }
    },
    [executeDirectFetch, executeExtensionFetch]
  );

  /**
   * Cancel current request
   */
  const cancelRequest = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsLoading(false);
  }, []);

  /**
   * Clear response
   */
  const clearResponse = useCallback(() => {
    setResponse(null);
  }, []);

  return {
    response,
    isLoading,
    executeRequest,
    cancelRequest,
    clearResponse,
    extensionStatus,
    checkExtension,
  };
};

export default useRequestExecutor;

