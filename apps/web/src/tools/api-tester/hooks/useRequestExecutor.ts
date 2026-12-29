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
  generateId,
  headersWithContentType,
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
  headersWithContentType(state.headers, state.body)
    .filter((h) => h.enabled && h.key)
    .forEach((h) => {
      headers[h.key] = h.value;
    });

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
        // The headers have no Content-Type, the browser sets it with boundary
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
  // Extensions before 1.1.0 also send disabled rows, so leave them out here
  const body =
    state.body.kind === 'urlencoded'
      ? { ...state.body, items: state.body.items.filter((i) => i.enabled && i.key) }
      : state.body;

  return {
    id: generateId(),
    method: state.method,
    url: fullUrl,
    headers: headersWithContentType(state.headers, state.body).map((h) => ({
      key: h.key,
      value: h.value,
      enabled: h.enabled,
    })),
    body,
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
      } finally {
        // Only now: the timeout also covers reading the body
        clearTimeout(timeoutId);
      }
    },
    []
  );

  /**
   * Execute request via extension
   */
  const executeExtensionFetch = useCallback(
    async (state: ApiTesterState, signal: AbortSignal): Promise<ResponseData> => {
      const requestId = generateId();
      const startTime = performance.now();

      try {
        // Get target origin
        const url = new URL(buildUrlWithParams(getBaseUrl(state.url), state.queryParams));
        const targetOrigin = url.origin;

        // Check permission
        const hasPermission = await untilAborted(checkPermission(targetOrigin), signal);

        if (!hasPermission) {
          // Request permission
          const granted = await untilAborted(requestPermission(targetOrigin), signal);

          if (!granted) {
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
        const result = await executeViaExtension(buildRequestSpec(state), signal);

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
        const errorMessage = err instanceof Error ? err.message : 'Extension request failed';
        const errorCode = (err as { code?: string })?.code || 'EXTENSION_ERROR';
        // Only the code: the message can contain the URL
        console.error('[useRequestExecutor] Extension request failed:', errorCode);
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
      setIsLoading(true);
      setResponse(null);
      const controller = new AbortController();
      abortControllerRef.current = controller;
      // A cancelled request can end after the next one has started
      const isCurrent = () => abortControllerRef.current === controller;

      try {
        const result =
          state.selectedMode === 'extension'
            ? await executeExtensionFetch(state, controller.signal)
            : await executeDirectFetch(state, controller);
        if (isCurrent()) setResponse(result);
        return result;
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

