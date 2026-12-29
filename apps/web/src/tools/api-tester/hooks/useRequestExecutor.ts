/**
 * useRequestExecutor - Hook for executing API requests, directly or through the extension
 */

import { useState, useCallback, useRef } from 'react';
import type { ApiTesterState, ResponseData } from '../types';
import { buildUrlWithParams, getBaseUrl, headersWithContentType } from '../utils';
import { canHaveBody } from '@/lib/http/editableRequest';
import { useAbortOnLeave } from '@/hooks/useAbortOnLeave';
import { useExtension } from '@/hooks/useExtension';
import {
  decodeTextBody,
  sendDirectly,
  sendThroughExtension,
  type HttpRequest,
  type HttpResult,
} from '@/lib/http';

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

const toHttpRequest = (state: ApiTesterState): HttpRequest => ({
  method: state.method,
  url: buildUrlWithParams(getBaseUrl(state.url), state.queryParams),
  headers: headersWithContentType(state.headers, state.body),
  body: canHaveBody(state.method) ? state.body : { kind: 'none' },
  timeoutMs: state.timeoutMs,
  redirect: state.followRedirects ? 'follow' : 'manual',
  credentials: state.credentials,
  includeCookies: state.includeCookies,
});

/** Add the request to the technical details of a failure of the extension */
const describeRequest = (result: HttpResult, state: ApiTesterState, url: string): HttpResult => {
  if (!result.error?.details) return result;
  const headers = state.headers.filter((h) => h.enabled && h.key).map((h) => `${h.key}: ${h.value}`);
  const details = [
    result.error.details,
    '\n--- Request Info ---',
    `URL: ${url}`,
    `Method: ${state.method}`,
    `Include Cookies: ${state.includeCookies}`,
    `Headers: ${headers.join(', ') || '(none)'}`,
  ].join('\n');
  return { ...result, error: { ...result.error, details } };
};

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

  const send = useCallback(
    async (state: ApiTesterState, signal: AbortSignal): Promise<ResponseData> => {
      const id = crypto.randomUUID();
      const request = toHttpRequest(state);
      if (state.selectedMode !== 'extension') {
        return { id, ...(await sendDirectly(request, signal)), method: 'cors' };
      }
      const client = { checkPermission, requestPermission, executeRequest: executeViaExtension };
      const result = decodeTextBody(await sendThroughExtension(request, client, signal));
      return { id, ...describeRequest(result, state, request.url), method: 'extension' };
    },
    [checkPermission, requestPermission, executeViaExtension]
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
        const result = await send(state, controller.signal);
        if (isCurrent()) setResponse(result);
        return result;
      } finally {
        if (isCurrent()) {
          setIsLoading(false);
          abortControllerRef.current = null;
        }
      }
    },
    [send]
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
