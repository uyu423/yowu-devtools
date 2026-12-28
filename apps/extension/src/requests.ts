/**
 * Sends requests for the web app.
 *
 * Headers, bodies and URLs can contain credentials: never write them to the
 * console, nor error messages of fetch, which can contain the URL.
 */

import {
  type RequestSpec,
  type ResponseSpec,
  ERROR_CODES,
  FORBIDDEN_HEADERS,
  HTTP_METHODS,
  isTextContentType,
} from '@yowu-devtools/shared';
import { withHeaderRule } from './headerRules';
import { hasPermission } from './permissions';

type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

const runningRequests = new Map<string, AbortController>();

/** Older versions of the web app leave out `enabled` */
const isEnabled = (row: { enabled?: boolean }): boolean => row.enabled !== false;

function buildHeaders(rows: RequestSpec['headers']): Record<string, string> {
  const forbidden = FORBIDDEN_HEADERS.map((name) => name.toLowerCase());
  return Object.fromEntries(
    rows
      .filter(isEnabled)
      .map(({ key, value }) => [key.trim(), value])
      .filter(([name]) => name && !forbidden.includes(name.toLowerCase()))
  );
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function buildBody(body: RequestSpec['body']): BodyInit | undefined {
  switch (body.kind) {
    case 'none':
      return undefined;

    case 'text':
    case 'json':
      return body.text;

    case 'urlencoded':
      return new URLSearchParams(
        body.items
          .filter((item) => isEnabled(item) && item.key)
          .map((item) => [item.key, item.value])
      );

    case 'multipart': {
      const form = new FormData();
      for (const item of body.items.filter(isEnabled)) {
        if (item.type === 'text') {
          form.append(item.key, item.textValue || '');
        } else if (item.fileData) {
          const file = new Blob([base64ToBytes(item.fileData)], {
            type: item.mimeType || 'application/octet-stream',
          });
          form.append(item.key, file, item.fileName || 'file');
        }
      }
      return form;
    }
  }
}

async function sendRequest(
  spec: RequestSpec,
  method: string,
  signal: AbortSignal
): Promise<ResponseSpec> {
  const { redirect, credentials, includeCookies } = spec.options;
  const startTime = performance.now();
  const response = await fetch(spec.url, {
    method,
    headers: buildHeaders(spec.headers),
    body: method === 'GET' || method === 'HEAD' ? undefined : buildBody(spec.body),
    redirect,
    // A Cookie header cannot be set, so the browser has to add the cookies
    credentials: includeCookies ? 'include' : credentials,
    cache: 'no-store',
    signal,
  });
  const timingMs = Math.round(performance.now() - startTime);

  const isText = isTextContentType(response.headers.get('content-type') ?? '');
  return {
    id: spec.id,
    ok: response.ok,
    status: response.status,
    statusText: response.statusText,
    headers: Object.fromEntries(response.headers),
    body: isText
      ? { kind: 'text', data: await response.text() }
      : {
          kind: 'base64',
          data: bytesToBase64(new Uint8Array(await response.arrayBuffer())),
        },
    timingMs,
  };
}

export async function executeRequest(spec: RequestSpec): Promise<ResponseSpec> {
  const startTime = performance.now();
  const fail = (code: ErrorCode, message: string, timingMs?: number): ResponseSpec => ({
    id: spec.id,
    ok: false,
    timingMs,
    error: { code, message },
  });

  let url: URL;
  try {
    url = new URL(spec.url);
  } catch {
    return fail(ERROR_CODES.INVALID_URL, `Invalid URL: ${spec.url}`);
  }
  const method = spec.method.toUpperCase();
  if (!HTTP_METHODS.some((supported) => supported === method)) {
    return fail(ERROR_CODES.INVALID_MESSAGE, `Invalid HTTP method: ${method}`);
  }

  // Registered before anything is awaited, so that it can be cancelled from the start
  const controller = new AbortController();
  runningRequests.set(spec.id, controller);
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    if (!(await hasPermission(url.origin))) {
      return fail(
        ERROR_CODES.PERMISSION_DENIED,
        `Permission not granted for ${url.origin}. Please grant permission first.`
      );
    }
    return await withHeaderRule(url.hostname, () => {
      controller.signal.throwIfAborted();
      // Runs until the body is complete
      timeoutId = setTimeout(
        () => controller.abort(ERROR_CODES.TIMEOUT),
        spec.options.timeoutMs
      );
      return sendRequest(spec, method, controller.signal);
    });
  } catch (error) {
    const timingMs = Math.round(performance.now() - startTime);
    // The first reason to abort wins
    switch (controller.signal.reason) {
      case ERROR_CODES.TIMEOUT:
        return fail(
          ERROR_CODES.TIMEOUT,
          `Request timeout after ${spec.options.timeoutMs}ms`,
          timingMs
        );
      case ERROR_CODES.CANCELLED:
        return fail(ERROR_CODES.CANCELLED, 'Request cancelled', timingMs);
      default:
        return fail(
          ERROR_CODES.NETWORK_ERROR,
          error instanceof Error ? error.message : 'Unknown error',
          timingMs
        );
    }
  } finally {
    clearTimeout(timeoutId);
    runningRequests.delete(spec.id);
  }
}

/**
 * Abort a running request. Returns false when there is none with this ID.
 */
export function cancelRequest(id: string): boolean {
  const controller = runningRequests.get(id);
  controller?.abort(ERROR_CODES.CANCELLED);
  return controller !== undefined;
}
