import { isTextContentType, type RequestSpec, type ResponseSpec } from '@yowu-devtools/shared';
import { base64ToBytes } from '@/lib/base64';
import { untilAborted } from './abort';
import { FAILURE_CODES, HttpError } from './failure';
import type { HttpFailure, HttpRequest, HttpResult } from './types';

/** What `useExtension` offers to send a request */
export interface ExtensionClient {
  checkPermission: (origin: string) => Promise<boolean>;
  requestPermission: (origin: string) => Promise<boolean>;
  executeRequest: (spec: RequestSpec, signal?: AbortSignal) => Promise<ResponseSpec>;
}

export const toRequestSpec = (request: HttpRequest): RequestSpec => ({
  id: crypto.randomUUID(),
  method: request.method,
  url: request.url,
  headers: request.headers.map(({ key, value, enabled }) => ({ key, value, enabled })),
  // Extensions before 1.1.0 also send disabled rows, so leave them out here
  body:
    request.body.kind === 'urlencoded'
      ? {
          ...request.body,
          items: request.body.items.filter((item) => item.enabled !== false && item.key),
        }
      : request.body,
  options: {
    timeoutMs: request.timeoutMs,
    redirect: request.redirect ?? 'follow',
    credentials: request.credentials === 'include' ? 'include' : 'omit',
    includeCookies: request.includeCookies,
  },
});

/** The extension returns some text types, such as YAML, as binary data */
export const decodeTextBody = <T extends Pick<HttpResult, 'body' | 'headers'>>(result: T): T =>
  result.body?.kind === 'base64' && isTextContentType(result.headers?.['content-type'] ?? '')
    ? {
        ...result,
        body: { kind: 'text', data: new TextDecoder().decode(base64ToBytes(result.body.data)) },
      }
    : result;

/** Statuses that must not have a body; the Response constructor rejects even an empty string */
const NULL_BODY_STATUSES = [204, 205, 304];

/** Response as fetch would return it. Throws an HttpError for a request that failed. */
export const toResponse = ({ status, statusText, headers, body, error }: ResponseSpec): Response => {
  // The extension reports failed requests as a response without a status
  if (error) throw new HttpError(error.code, error.message);
  const hasBody = body && !NULL_BODY_STATUSES.includes(status ?? 200);
  return new Response(
    // Bytes, because a string would be encoded as UTF-8 again
    !hasBody ? null : body.kind === 'base64' ? base64ToBytes(body.data) : body.data,
    { status, statusText, headers }
  );
};

const describeThrown = (error: unknown): HttpFailure => {
  const { code, details } = (error ?? {}) as { code?: string; details?: string };
  const message = error instanceof Error ? error.message : 'Extension request failed';
  const stack = error instanceof Error && error.stack ? `\n\nStack Trace:\n${error.stack}` : '';
  return {
    code: code || FAILURE_CODES.EXTENSION_ERROR,
    message,
    details: details || `Error: ${message}${stack}`,
  };
};

/**
 * Send a request through the extension and ask for the permission first if it is
 * missing. Never rejects: a failure is part of the result.
 */
export const sendThroughExtension = async (
  request: HttpRequest,
  { checkPermission, requestPermission, executeRequest }: ExtensionClient,
  signal: AbortSignal
): Promise<HttpResult> => {
  const startTime = performance.now();
  const fail = (error: HttpFailure): HttpResult => ({
    ok: false,
    timingMs: Math.round(performance.now() - startTime),
    error,
  });

  try {
    const { origin } = new URL(request.url);
    const isAllowed =
      (await untilAborted(checkPermission(origin), signal)) ||
      (await untilAborted(requestPermission(origin), signal));
    if (!isAllowed) {
      return fail({
        code: FAILURE_CODES.PERMISSION_DENIED,
        message: `Permission denied for ${origin}. Please grant permission and try again.`,
        origin,
      });
    }

    const result = await executeRequest(toRequestSpec(request), signal);
    switch (result.error?.code) {
      case FAILURE_CODES.TIMEOUT:
        return { ...result, error: { ...result.error, timeoutMs: request.timeoutMs } };
      case FAILURE_CODES.PERMISSION_DENIED:
        return { ...result, error: { ...result.error, origin } };
      default:
        return result;
    }
  } catch (error) {
    if (signal.aborted) {
      return fail({ code: FAILURE_CODES.CANCELLED, message: 'Request cancelled' });
    }
    const failure = describeThrown(error);
    // Only the code: the message can contain the URL
    console.error('[http] Extension request failed:', failure.code);
    return fail(failure);
  }
};
