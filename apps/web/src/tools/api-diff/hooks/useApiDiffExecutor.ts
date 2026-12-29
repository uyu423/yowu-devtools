/**
 * useApiDiffExecutor - Hook for executing API requests for diff comparison
 * Supports both direct fetch and Chrome extension mode
 */

import { useState, useCallback, useRef } from 'react';
import type { ApiDiffState, ResponseSide, KeyValuePair, ResponseError } from '../types';
import { DEFAULT_TIMEOUT_MS } from '../constants';
import { useAbortOnLeave } from '@/hooks/useAbortOnLeave';
import { useExtension } from '@/hooks/useExtension';
import { base64ToBytes } from '@/lib/base64';
import {
  sendDirectly,
  sendThroughExtension,
  type HttpFailure,
  type HttpRequest,
  type HttpResult,
} from '@/lib/http';

interface UseApiDiffExecutorReturn {
  /** Whether requests are in progress */
  isLoading: boolean;
  /** Execute requests to both domains */
  executeRequests: (state: ApiDiffState, forceExtension?: boolean) => Promise<{
    responseA: ResponseSide;
    responseB: ResponseSide;
    /** True when the user cancelled; the responses are then meaningless */
    cancelled: boolean;
  }>;
  /** Cancel current requests */
  cancelRequests: () => void;
  /** Extension status */
  extensionStatus: ReturnType<typeof useExtension>['status'];
  /** Check extension connection */
  checkExtension: () => Promise<boolean>;
  /** Whether extension is available */
  isExtensionAvailable: boolean;
}

/**
 * Build URL from domain, path, and params
 */
const buildUrl = (domain: string, path: string, params: KeyValuePair[]): string => {
  // Ensure domain doesn't have trailing slash
  const cleanDomain = domain.replace(/\/+$/, '');
  // Ensure path starts with /
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  // Build query string
  const queryParams = params
    .filter((p) => p.key.trim())
    .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
    .join('&');

  const url = `${cleanDomain}${cleanPath}`;
  return queryParams ? `${url}?${queryParams}` : url;
};

const toHttpRequest = (state: ApiDiffState, domain: string): HttpRequest => {
  const hasBody = state.body !== '' && state.method !== 'GET';
  const headers = state.headers
    .filter((h) => h.key.trim())
    .map(({ key, value }) => ({ key, value, enabled: true }));
  if (hasBody && !headers.some((h) => h.key.toLowerCase() === 'content-type')) {
    headers.push({ key: 'Content-Type', value: 'application/json', enabled: true });
  }

  return {
    method: state.method,
    url: buildUrl(domain, state.path, state.params),
    headers,
    body: hasBody ? { kind: 'json', text: state.body } : { kind: 'none' },
    timeoutMs: DEFAULT_TIMEOUT_MS,
    includeCookies: state.includeCookies,
  };
};

const toResponseError = ({ code, message, origin }: HttpFailure): ResponseError => {
  switch (code) {
    case 'TIMEOUT':
    case 'CANCELLED':
    case 'CORS_ERROR':
      return { code };
    case 'PERMISSION_DENIED':
      return { code, origin };
    case 'NETWORK_ERROR':
      return { code, message };
    default:
      return { code: 'UNKNOWN', message };
  }
};

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const readBody = (body: HttpResult['body']) => {
  if (!body) return { rawBody: null, sizeBytes: null };
  // The extension returns bodies without a text type as base64
  const bytes = body.kind === 'base64' ? base64ToBytes(body.data) : null;
  const rawBody = bytes ? new TextDecoder().decode(bytes) : body.data;
  return {
    rawBody,
    sizeBytes: bytes?.length ?? new Blob([rawBody]).size,
    parsedJson: parseJson(rawBody),
  };
};

const toResponseSide = (result: HttpResult, method: ResponseSide['method']): ResponseSide => ({
  ok: result.ok,
  status: result.status || null,
  elapsedMs: result.timingMs ?? null,
  headers: result.headers ?? {},
  method,
  ...(result.error
    ? { rawBody: null, sizeBytes: null, error: toResponseError(result.error) }
    : readBody(result.body)),
});

export const useApiDiffExecutor = (): UseApiDiffExecutorReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  useAbortOnLeave(abortControllerRef);

  const {
    status: extensionStatus,
    isAvailable: isExtensionAvailable,
    executeRequest: executeViaExtension,
    checkConnection: checkExtension,
    checkPermission,
    requestPermission,
  } = useExtension({ autoCheck: true });

  const send = useCallback(
    async (request: HttpRequest, viaExtension: boolean, signal: AbortSignal) => {
      if (!viaExtension) {
        return toResponseSide(await sendDirectly(request, signal, { readAs: 'text' }), 'direct');
      }
      const startTime = performance.now();
      const client = { checkPermission, requestPermission, executeRequest: executeViaExtension };
      const result = await sendThroughExtension(request, client, signal);
      const timingMs = result.timingMs || Math.round(performance.now() - startTime);
      return toResponseSide({ ...result, timingMs }, 'extension');
    },
    [checkPermission, requestPermission, executeViaExtension]
  );

  /**
   * Execute requests to both domains
   * @param state The API diff state
   * @param forceExtension If true, always use extension for requests (for CORS bypass)
   */
  const executeRequests = useCallback(
    async (state: ApiDiffState, forceExtension = false) => {
      setIsLoading(true);
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const viaExtension = (forceExtension || isExtensionAvailable) && isExtensionAvailable;

      try {
        const [responseA, responseB] = await Promise.all(
          [state.domainA, state.domainB].map((domain) =>
            send(toHttpRequest(state, domain), viaExtension, controller.signal)
          )
        );
        return { responseA, responseB, cancelled: controller.signal.aborted };
      } finally {
        // A cancelled run can end after the next one has started
        if (abortControllerRef.current === controller) {
          setIsLoading(false);
          abortControllerRef.current = null;
        }
      }
    },
    [send, isExtensionAvailable]
  );

  /**
   * Cancel current requests
   */
  const cancelRequests = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsLoading(false);
  }, []);

  return {
    isLoading,
    executeRequests,
    cancelRequests,
    extensionStatus,
    checkExtension,
    isExtensionAvailable,
  };
};
