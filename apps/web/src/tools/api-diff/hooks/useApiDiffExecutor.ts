import { useCallback, useRef, useState } from 'react';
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
import type { ApiDiffState, ResponseError, ResponseSide } from '../types';
import { buildUrl } from '../utils/curl';

export const TIMEOUT_MS = 10_000;

export interface Responses {
  responseA: ResponseSide;
  responseB: ResponseSide;
}

const toHttpRequest = (state: ApiDiffState, domain: string): HttpRequest => {
  const hasBody = state.body !== '' && state.method !== 'GET';
  const headers = state.headers
    .filter((h) => h.key.trim())
    .map(({ key, value }) => ({ key, value, enabled: true }));
  if (hasBody && !headers.some((h) => h.key.toLowerCase() === 'content-type')) {
    headers.push({
      key: 'Content-Type',
      value: 'application/json',
      enabled: true,
    });
  }

  return {
    method: state.method,
    url: buildUrl(domain, state.path, state.params),
    headers,
    body: hasBody ? { kind: 'json', text: state.body } : { kind: 'none' },
    timeoutMs: TIMEOUT_MS,
    includeCookies: state.includeCookies,
  };
};

const toResponseError = ({
  code,
  message,
  origin,
}: HttpFailure): ResponseError => {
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

const readBody = (body: HttpResult['body']) => {
  if (!body) return { rawBody: null, sizeBytes: null };
  // The extension returns bodies without a text type as base64
  const bytes = body.kind === 'base64' ? base64ToBytes(body.data) : null;
  const rawBody = bytes ? new TextDecoder().decode(bytes) : body.data;
  return { rawBody, sizeBytes: bytes?.length ?? new Blob([rawBody]).size };
};

const toResponseSide = (
  result: HttpResult,
  method: ResponseSide['method']
): ResponseSide => ({
  ok: result.ok,
  status: result.status || null,
  elapsedMs: result.timingMs ?? null,
  headers: result.headers ?? {},
  method,
  ...(result.error
    ? { rawBody: null, sizeBytes: null, error: toResponseError(result.error) }
    : readBody(result.body)),
});

/** Sends the request to both domains and keeps the responses until the next run */
export function useApiDiffExecutor() {
  const [responses, setResponses] = useState<Responses | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  useAbortOnLeave(abortControllerRef);

  const {
    status: extensionStatus,
    executeRequest,
    checkConnection: checkExtension,
    checkPermission,
    requestPermission,
  } = useExtension({ autoCheck: true });

  const send = async (
    request: HttpRequest,
    viaExtension: boolean,
    signal: AbortSignal
  ) => {
    if (!viaExtension) {
      const result = await sendDirectly(request, signal, { readAs: 'text' });
      return toResponseSide(result, 'direct');
    }
    const startTime = performance.now();
    const client = { checkPermission, requestPermission, executeRequest };
    const result = await sendThroughExtension(request, client, signal);
    const timingMs =
      result.timingMs || Math.round(performance.now() - startTime);
    return toResponseSide({ ...result, timingMs }, 'extension');
  };

  /** Null if the user has cancelled */
  const executeRequests = async (
    state: ApiDiffState,
    usesExtension: (domain: string) => boolean
  ): Promise<Responses | null> => {
    setIsLoading(true);
    setResponses(null);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const [responseA, responseB] = await Promise.all(
        [state.domainA, state.domainB].map((domain) =>
          send(
            toHttpRequest(state, domain),
            usesExtension(domain),
            controller.signal
          )
        )
      );
      if (controller.signal.aborted) return null;
      setResponses({ responseA, responseB });
      return { responseA, responseB };
    } finally {
      // A cancelled run can end after the next one has started
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    }
  };

  const cancelRequests = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsLoading(false);
  }, []);

  /** Also stops a running request, whose response belongs to the old input */
  const clearResponses = () => {
    cancelRequests();
    setResponses(null);
  };

  return {
    responses,
    isLoading,
    executeRequests,
    cancelRequests,
    clearResponses,
    extensionStatus,
    checkExtension,
  };
}
