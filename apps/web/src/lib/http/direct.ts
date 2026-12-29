import { isTextContentType, type RequestBody } from '@yowu-devtools/shared';
import { base64ToBytes, bytesToBase64 } from '@/lib/base64';
import { createTimeLimit } from './abort';
import { FAILURE_CODES, getFetchFailureCode } from './failure';
import type { HttpFailure, HttpRequest, HttpResult } from './types';

const toFetchBody = (body: RequestBody): BodyInit | undefined => {
  switch (body.kind) {
    case 'none':
      return undefined;
    case 'text':
    case 'json':
      return body.text;
    case 'urlencoded':
      return new URLSearchParams(
        body.items
          .filter((item) => item.enabled !== false && item.key)
          .map((item) => [item.key, item.value])
      );
    case 'multipart': {
      const form = new FormData();
      for (const item of body.items) {
        if (item.type === 'text') {
          form.append(item.key, item.textValue || '');
        } else if (item.fileData && item.fileName) {
          const type = item.mimeType || 'application/octet-stream';
          form.append(item.key, new Blob([base64ToBytes(item.fileData)], { type }), item.fileName);
        }
      }
      return form;
    }
  }
};

export const toFetchOptions = (request: HttpRequest): RequestInit => ({
  method: request.method,
  headers: Object.fromEntries(
    request.headers.filter((row) => row.enabled && row.key).map((row) => [row.key, row.value])
  ),
  body: toFetchBody(request.body),
  redirect: request.redirect,
  credentials: request.credentials,
});

const readBody = async (response: Response, readAs: 'text' | 'type'): Promise<HttpResult['body']> =>
  readAs === 'text' || isTextContentType(response.headers.get('content-type') ?? '')
    ? { kind: 'text', data: await response.text() }
    : { kind: 'base64', data: bytesToBase64(new Uint8Array(await response.arrayBuffer())) };

/**
 * Send a request with fetch. Never rejects: a failure is part of the result.
 * The time limit covers the body too.
 */
export const sendDirectly = async (
  request: HttpRequest,
  cancelSignal: AbortSignal,
  /** `type` returns a body without a text type as base64 */
  { readAs = 'type' }: { readAs?: 'text' | 'type' } = {}
): Promise<HttpResult> => {
  const startTime = performance.now();
  const elapsed = () => Math.round(performance.now() - startTime);
  const limit = createTimeLimit(request.timeoutMs, cancelSignal);
  let options: RequestInit = {};
  let hasResponse = false;

  const explain = (error: unknown): HttpFailure => {
    if (limit.isTimedOut()) {
      const { timeoutMs } = request;
      return {
        code: FAILURE_CODES.TIMEOUT,
        message: `Request timeout after ${timeoutMs}ms`,
        timeoutMs,
      };
    }
    if (limit.signal.aborted) {
      return { code: FAILURE_CODES.CANCELLED, message: 'Request cancelled' };
    }
    // Once there is a response, CORS has allowed the request
    const code =
      hasResponse && error instanceof Error
        ? FAILURE_CODES.NETWORK_ERROR
        : getFetchFailureCode(error, request.url, options);
    if (code === FAILURE_CODES.CORS_ERROR) {
      return {
        code,
        message: 'Request failed. This may be due to CORS restrictions. Try using Extension mode.',
      };
    }
    return { code, message: error instanceof Error ? error.message : 'An unknown error occurred' };
  };

  try {
    options = toFetchOptions(request);
    const response = await fetch(request.url, { ...options, signal: limit.signal });
    hasResponse = true;
    // Until the headers, as the network panel of the browser shows it
    const timingMs = elapsed();
    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers),
      body: await readBody(response, readAs),
      timingMs,
    };
  } catch (error) {
    return { ok: false, timingMs: elapsed(), error: explain(error) };
  } finally {
    limit.release();
  }
};
