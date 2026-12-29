import type { ResponseSpec } from '@yowu-devtools/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  sendDirectly,
  sendThroughExtension,
  toFetchOptions,
  toRequestSpec,
  toResponse,
  type ExtensionClient,
  type HttpRequest,
} from '.';

const request = (overrides: Partial<HttpRequest> = {}): HttpRequest => ({
  method: 'GET',
  url: 'https://api.test/items',
  headers: [],
  body: { kind: 'none' },
  timeoutMs: 1000,
  ...overrides,
});
const send = (overrides: Partial<HttpRequest> = {}) =>
  sendDirectly(request(overrides), new AbortController().signal);

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('failures of fetch', () => {
  const failWith = (error: unknown) => vi.stubGlobal('fetch', async () => Promise.reject(error));

  it.each(['Failed to fetch', 'NetworkError when attempting to fetch resource.', 'Load failed'])(
    'suspects CORS whatever the browser says: %s',
    async (message) => {
      failWith(new TypeError(message));
      const result = await send();
      expect(result).toMatchObject({ ok: false, error: { code: 'CORS_ERROR' } });
      expect(result.status).toBeUndefined();
    }
  );

  it.each<[string, Partial<HttpRequest>]>([
    ['its own origin', { url: '/items' }],
    ['an address that is not a URL', { url: 'https://' }],
    ['a header with an invalid name', { headers: [{ key: 'not valid', value: '1', enabled: true }] }],
  ])('does not suspect CORS for %s', async (_name, overrides) => {
    failWith(new TypeError('Failed to fetch'));
    expect((await send(overrides)).error).toEqual({
      code: 'NETWORK_ERROR',
      message: 'Failed to fetch',
    });
  });

  it('does not suspect CORS without a connection', async () => {
    failWith(new TypeError('Failed to fetch'));
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect((await send()).error?.code).toBe('NETWORK_ERROR');
  });

  it('does not suspect CORS once the server has answered', async () => {
    const body = new ReadableStream({ pull: (stream) => stream.error(new TypeError('network error')) });
    vi.stubGlobal('fetch', async () => new Response(body));
    expect((await send()).error).toEqual({ code: 'NETWORK_ERROR', message: 'network error' });
  });

  it('sends nothing that was cancelled before', async () => {
    vi.stubGlobal('fetch', async (_url: string, { signal }: RequestInit) => signal!.throwIfAborted());
    expect((await sendDirectly(request(), AbortSignal.abort())).error?.code).toBe('CANCELLED');
  });
});

it('reads a body without a text type as text when asked', async () => {
  vi.stubGlobal('fetch', async () => new Response(new TextEncoder().encode('한')));
  const { signal } = new AbortController();
  expect((await sendDirectly(request(), signal)).body).toEqual({ kind: 'base64', data: '7ZWc' });
  expect((await sendDirectly(request(), signal, { readAs: 'text' })).body).toEqual({
    kind: 'text',
    data: '한',
  });
});

it('treats form fields without a switch as enabled in both ways', () => {
  const form = request({
    method: 'POST',
    body: { kind: 'urlencoded', items: [{ key: 'a', value: '1' }, { key: 'b', value: '2', enabled: false }] },
  });
  expect(String(toFetchOptions(form).body)).toBe('a=1');
  expect(toRequestSpec(form).body).toEqual({ kind: 'urlencoded', items: [{ key: 'a', value: '1' }] });
});

describe('through the extension', () => {
  const client = (answer: Partial<ResponseSpec>): ExtensionClient => ({
    checkPermission: async () => true,
    requestPermission: async () => false,
    executeRequest: async ({ id }) => ({ id, ok: false, ...answer }),
  });
  const { signal } = new AbortController();

  it('names the limit and the origin that the extension only puts in its message', async () => {
    const timeout = client({ error: { code: 'TIMEOUT', message: 'x' } });
    expect((await sendThroughExtension(request(), timeout, signal)).error).toEqual({
      code: 'TIMEOUT', message: 'x', timeoutMs: 1000,
    });
    // The permission was removed in the extension after the web app had asked for it
    const denied = client({ error: { code: 'PERMISSION_DENIED', message: 'x' } });
    expect((await sendThroughExtension(request(), denied, signal)).error).toEqual({
      code: 'PERMISSION_DENIED', message: 'x', origin: 'https://api.test',
    });
  });

  it('converts answers to responses of fetch', async () => {
    const response = toResponse({
      id: '1', ok: true, status: 201, statusText: 'Created', headers: { 'x-a': '1' },
      body: { kind: 'base64', data: 'AP8Q' },
    });
    expect([response.status, response.statusText, response.headers.get('x-a')]).toEqual([201, 'Created', '1']);
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([0, 255, 16]);
    expect(toResponse({ id: '1', ok: true, status: 204, body: { kind: 'text', data: '' } }).body).toBeNull();
    expect(() => toResponse({ id: '1', ok: false, error: { code: 'TIMEOUT', message: 'late' } })).toThrow(
      expect.objectContaining({ code: 'TIMEOUT', message: 'late' })
    );
  });
});
