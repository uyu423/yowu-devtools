import { act, renderHook, waitFor } from '@testing-library/react';
import type { RequestSpec, ResponseSpec } from '@yowu-devtools/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_STATE } from '../constants';
import type { ApiDiffState } from '../types';
import { useApiDiffExecutor } from '.';

const state = (overrides: Partial<ApiDiffState> = {}): ApiDiffState => ({
  ...DEFAULT_STATE,
  path: '/users',
  params: [],
  headers: [],
  domainA: 'https://a.dev/',
  domainB: 'https://b.dev',
  ...overrides,
});

type FetchMock = (url: string, init: RequestInit) => Promise<Response>;
type Message = { type: string; payload?: unknown };
interface Bridge {
  granted?: boolean;
  grantOnRequest?: boolean;
  respond?: (spec: RequestSpec) => Partial<ResponseSpec> | { type: string; error: object };
}

/** Installs a fake extension and returns the messages it received. */
function installExtension({ granted = true, grantOnRequest = false, respond }: Bridge = {}) {
  const messages: Message[] = [];
  vi.stubGlobal('chrome', {
    runtime: {
      sendMessage: (_id: string, message: Message, reply: (response: unknown) => void) => {
        messages.push(message);
        switch (message.type) {
          case 'PING':
            return reply({ type: 'PONG', version: '1.0.0' });
          case 'CHECK_PERMISSION':
            return reply({ type: 'PERMISSION_STATUS', payload: { granted } });
          case 'REQUEST_PERMISSION':
            return reply({ type: 'PERMISSION_STATUS', payload: { granted: grantOnRequest } });
          default: {
            const spec = message.payload as RequestSpec;
            const result = respond?.(spec) ?? {};
            return reply(
              'type' in result
                ? result
                : { type: 'RESPONSE', payload: { id: spec.id, ok: true, ...result } }
            );
          }
        }
      },
    },
  });
  const specs = () =>
    messages.filter((m) => m.type === 'EXECUTE_REQUEST').map((m) => m.payload as RequestSpec);
  return { messages, specs };
}

async function setup(status: 'connected' | 'not-installed') {
  const view = renderHook(() => useApiDiffExecutor());
  await waitFor(() => expect(view.result.current.extensionStatus).toBe(status));
  const run = async (s = state(), force?: boolean) => {
    let responses!: Awaited<ReturnType<typeof view.result.current.executeRequests>>;
    await act(async () => {
      responses = await view.result.current.executeRequests(s, force);
    });
    return responses;
  };
  return { ...view, run };
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('direct requests', () => {
  it('sends the same request to both domains and parses each response', async () => {
    const fetchMock = vi.fn<FetchMock>(async (url) =>
      url.startsWith('https://a.dev/')
        ? new Response('{"이름":1}', { status: 200, headers: { 'X-From': 'a' } })
        : new Response('not json', { status: 503 })
    );
    vi.stubGlobal('fetch', fetchMock);
    const { run, result } = await setup('not-installed');
    const { responseA, responseB } = await run(
      state({
        method: 'POST',
        body: '{"x":1}',
        params: [{ id: '1', key: 'q', value: 'a b' }],
        headers: [
          { id: '2', key: 'X-Id', value: '7' },
          { id: '3', key: '', value: 'skip' },
        ],
      })
    );

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://a.dev/users?q=a%20b',
      'https://b.dev/users?q=a%20b',
    ]);
    for (const [, init] of fetchMock.mock.calls) {
      expect(init).toMatchObject({
        method: 'POST',
        body: '{"x":1}',
        headers: { 'X-Id': '7', 'Content-Type': 'application/json' },
      });
    }
    expect(responseA).toMatchObject({
      ok: true,
      status: 200,
      sizeBytes: 12, // two Korean letters take three bytes each
      rawBody: '{"이름":1}',
      parsedJson: { 이름: 1 },
      method: 'direct',
    });
    expect(responseA.headers['x-from']).toBe('a');
    expect(responseB).toMatchObject({ ok: false, status: 503, rawBody: 'not json' });
    expect(responseB.parsedJson).toBeUndefined();
    expect(result.current.isLoading).toBe(false);
  });

  it('sends no body or content type with GET and accepts a path without a slash', async () => {
    const fetchMock = vi.fn<FetchMock>(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
    const { run } = await setup('not-installed');
    await run(state({ path: 'v1', body: '{"left":"over"}' }));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://a.dev/v1');
    expect(init.body).toBeUndefined();
    expect(init.headers).toEqual({});
  });

  it('keeps a content type set by the user', async () => {
    const fetchMock = vi.fn<FetchMock>(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
    const { run } = await setup('not-installed');
    await run(
      state({
        method: 'PUT',
        body: 'a=1',
        headers: [{ id: '1', key: 'content-type', value: 'text/plain' }],
      })
    );
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ 'content-type': 'text/plain' });
  });

  it.each([
    ['a blocked cross-origin request', new TypeError('Failed to fetch'), 'CORS_ERROR'],
    ['a Firefox network error', new TypeError('NetworkError when attempting'), 'CORS_ERROR'],
    ['another error', new Error('socket closed'), 'NETWORK_ERROR'],
    ['a thrown non-error', 'boom', 'UNKNOWN'],
  ])('classifies %s without failing the other side', async (_name, failure, code) => {
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.startsWith('https://a.dev/')) throw failure;
      return new Response('{}');
    });
    const { run } = await setup('not-installed');
    const { responseA, responseB } = await run();
    expect(responseA).toMatchObject({ ok: false, status: null, rawBody: null, error: { code } });
    expect(responseB).toMatchObject({ ok: true, status: 200 });
    expect(responseB.error).toBeUndefined();
  });

  /** Rejects the way fetch does once the request is aborted. */
  const untilAborted = (signal: AbortSignal) =>
    new Promise<never>((_resolve, reject) => {
      signal.addEventListener('abort', () =>
        reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
      );
    });

  it.each([
    ['answer', async (signal: AbortSignal) => untilAborted(signal)],
    [
      'finish its body',
      async (signal: AbortSignal) =>
        Object.assign(new Response(''), { text: () => untilAborted(signal) }),
    ],
  ])('gives up after ten seconds on a server that does not %s', async (_name, slow) => {
    vi.stubGlobal('fetch', (url: string, { signal }: { signal: AbortSignal }) =>
      url.startsWith('https://a.dev/') ? slow(signal) : Promise.resolve(new Response('{}'))
    );
    const { result } = await setup('not-installed');
    vi.useFakeTimers();
    let settled = false;
    let pending!: ReturnType<typeof result.current.executeRequests>;
    act(() => {
      pending = result.current.executeRequests(state());
      void pending.then(() => (settled = true));
    });
    await act(() => vi.advanceTimersByTimeAsync(9_999));
    expect(settled).toBe(false);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(settled).toBe(true);
    const { responseA, responseB, cancelled } = await pending;
    expect(responseA).toMatchObject({ ok: false, status: null, error: { code: 'TIMEOUT' } });
    expect(responseB).toMatchObject({ ok: true, status: 200 });
    expect(cancelled).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('aborts both running requests on cancel', async () => {
    const signals: AbortSignal[] = [];
    vi.stubGlobal(
      'fetch',
      (_url: string, { signal }: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          signals.push(signal);
          signal.addEventListener('abort', () =>
            reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
          );
        })
    );
    const { result } = await setup('not-installed');
    let pending!: ReturnType<typeof result.current.executeRequests>;
    act(() => void (pending = result.current.executeRequests(state())));
    expect(result.current.isLoading).toBe(true);
    await act(async () => {
      result.current.cancelRequests();
      await pending;
    });
    expect(signals.map((s) => s.aborted)).toEqual([true, true]);
    expect(result.current.isLoading).toBe(false);
    const { responseA, responseB, cancelled } = await pending;
    expect(cancelled).toBe(true);
    expect(responseA.error?.code).toBe('CANCELLED');
    expect([responseA.ok, responseB.ok, responseA.rawBody]).toEqual([false, false, null]);
  });
});

describe('extension requests', () => {
  it('passes the whole request to the extension instead of fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { specs } = installExtension({
      respond: ({ url }) => ({
        status: 200,
        timingMs: 42,
        headers: { server: 'x' },
        body: { kind: 'text', data: JSON.stringify({ url }) },
      }),
    });
    const { run } = await setup('connected');
    const { responseA, responseB } = await run(
      state({
        method: 'PATCH',
        body: '{"x":1}',
        headers: [{ id: '1', key: 'X-Id', value: '7' }],
        includeCookies: true,
      }),
      true
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(specs().map((s) => s.url)).toEqual(['https://a.dev/users', 'https://b.dev/users']);
    expect(specs()[0]).toMatchObject({
      method: 'PATCH',
      headers: [
        { key: 'X-Id', value: '7', enabled: true },
        { key: 'Content-Type', value: 'application/json', enabled: true },
      ],
      body: { kind: 'json', text: '{"x":1}' },
      options: { includeCookies: true },
    });
    expect(responseA).toMatchObject({
      ok: true,
      status: 200,
      elapsedMs: 42,
      headers: { server: 'x' },
      parsedJson: { url: 'https://a.dev/users' },
      method: 'extension',
    });
    expect(responseB.parsedJson).toEqual({ url: 'https://b.dev/users' });
  });

  it('decodes base64 bodies and tolerates an empty response', async () => {
    const { specs } = installExtension({
      respond: ({ url }) =>
        url.includes('a.dev')
          ? { status: 200, body: { kind: 'base64', data: btoa('plain text') } }
          : { status: 204 },
    });
    const { run } = await setup('connected');
    const { responseA, responseB } = await run(state({ body: 'ignored for GET' }));
    expect(specs()[0].body).toEqual({ kind: 'none' });
    expect(responseA).toMatchObject({ rawBody: 'plain text', sizeBytes: 10 });
    expect(responseA.parsedJson).toBeUndefined();
    expect(responseB).toMatchObject({ ok: true, status: 204, headers: {} });
  });

  it('decodes base64 bodies as UTF-8 and reports their size in bytes', async () => {
    installExtension({
      // The UTF-8 bytes of {"이름":"é"}
      respond: () => ({ status: 200, body: { kind: 'base64', data: 'eyLsnbTrpoQiOiLDqSJ9' } }),
    });
    const { run } = await setup('connected');
    const { responseA } = await run();
    expect(responseA.rawBody).toBe('{"이름":"é"}');
    expect(responseA.parsedJson).toEqual({ 이름: 'é' });
    expect(responseA.sizeBytes).toBe(15);
  });

  it('asks for permission first and sends the request once granted', async () => {
    const { messages } = installExtension({
      granted: false,
      grantOnRequest: true,
      respond: () => ({ status: 200, body: { kind: 'text', data: '1' } }),
    });
    const { run } = await setup('connected');
    const { responseA } = await run();
    expect(responseA.parsedJson).toBe(1);
    const asked = messages.filter((m) => m.type === 'REQUEST_PERMISSION').map((m) => m.payload);
    expect(asked).toEqual([{ origin: 'https://a.dev' }, { origin: 'https://b.dev' }]);
  });

  it('reports a refused permission and sends nothing', async () => {
    const { specs } = installExtension({ granted: false });
    const { run } = await setup('connected');
    const { responseA } = await run();
    expect(responseA).toMatchObject({
      ok: false,
      status: null,
      error: { code: 'PERMISSION_DENIED', origin: 'https://a.dev' },
    });
    expect(specs()).toEqual([]);
  });

  it('recognises a timeout and a missing permission reported by the extension', async () => {
    installExtension({
      respond: ({ url }) => ({
        ok: false,
        error: url.includes('a.dev')
          ? { code: 'TIMEOUT', message: 'Request timeout after 10000ms' }
          : { code: 'PERMISSION_DENIED', message: 'Permission not granted' },
      }),
    });
    const { run } = await setup('connected');
    const { responseA, responseB } = await run();
    expect(responseA.error).toEqual({ code: 'TIMEOUT' });
    expect(responseB.error).toEqual({ code: 'PERMISSION_DENIED', origin: 'https://b.dev' });
  });

  it('reports errors returned by the extension', async () => {
    installExtension({
      respond: ({ url }) =>
        url.includes('a.dev')
          ? { ok: false, error: { code: 'NETWORK_ERROR', message: 'DNS failed' } }
          : { type: 'ERROR', error: { code: 'INVALID_MESSAGE', message: 'Bad message' } },
    });
    const { run } = await setup('connected');
    const { responseA, responseB } = await run();
    expect(responseA).toMatchObject({
      ok: false,
      status: null,
      error: { code: 'NETWORK_ERROR', message: 'DNS failed' },
    });
    expect(responseB).toMatchObject({
      ok: false,
      status: null,
      error: { code: 'UNKNOWN', message: 'Bad message' },
    });
  });

  it.each([
    ['cancels', (view: Awaited<ReturnType<typeof setup>>) => view.result.current.cancelRequests()],
    ['leaves the tool', (view: Awaited<ReturnType<typeof setup>>) => view.unmount()],
  ])('stops both requests in the extension when the user %s', async (_name, stop) => {
    const { messages, specs } = installExtension();
    const { runtime } = (globalThis as unknown as { chrome: { runtime: { sendMessage: unknown } } })
      .chrome;
    const send = runtime.sendMessage as (...args: unknown[]) => void;
    runtime.sendMessage = (id: string, message: Message, reply: unknown) =>
      // Never answers the requests themselves
      send(id, message, message.type === 'EXECUTE_REQUEST' ? () => {} : reply);
    const view = await setup('connected');
    let pending!: ReturnType<typeof view.result.current.executeRequests>;
    act(() => void (pending = view.result.current.executeRequests(state())));
    await waitFor(() => expect(specs()).toHaveLength(2));
    await act(async () => {
      stop(view);
      await pending;
    });
    const { cancelled, responseA, responseB } = await pending;
    expect(cancelled).toBe(true);
    expect([responseA.error?.code, responseB.error?.code]).toEqual(['CANCELLED', 'CANCELLED']);
    expect(messages.filter((m) => m.type === 'CANCEL_REQUEST').map((m) => m.payload)).toEqual(
      specs().map(({ id }) => ({ id }))
    );
  });

  it('reports a domain that is not a valid URL', async () => {
    const { specs } = installExtension({ respond: () => ({ status: 200 }) });
    const { run } = await setup('connected');
    const { responseA, responseB } = await run(state({ domainA: 'not a url' }));
    expect(responseA).toMatchObject({ ok: false, status: null, error: { code: 'UNKNOWN' } });
    expect(responseB.status).toBe(200);
    expect(specs()).toHaveLength(1);
  });

  it('falls back to fetch when forced but no extension is installed', async () => {
    vi.stubGlobal('fetch', async () => new Response('{}'));
    const { run } = await setup('not-installed');
    const { responseA } = await run(state(), true);
    expect(responseA).toMatchObject({ ok: true, method: 'direct' });
  });
});
