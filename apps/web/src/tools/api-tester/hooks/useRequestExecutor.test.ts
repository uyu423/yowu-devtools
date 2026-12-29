import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RequestSpec } from '@yowu-devtools/shared';
import type { ApiTesterState, ResponseData } from '../types';
import { createKeyValueItem } from '@/lib/http/editableRequest';
import { useRequestExecutor } from './useRequestExecutor';

const request = (overrides: Partial<ApiTesterState> = {}): ApiTesterState => ({
  method: 'GET',
  url: 'https://api.test/users',
  queryParams: [],
  headers: [],
  body: { kind: 'none' },
  timeoutMs: 5000,
  followRedirects: true,
  credentials: 'omit',
  includeCookies: false,
  selectedMode: 'direct',
  activeTab: 'params',
  responseTab: 'body',
  ...overrides,
});

const fetchMock = vi.fn<typeof fetch>();

async function setup() {
  const { result } = renderHook(() => useRequestExecutor());
  await waitFor(() => expect(result.current.extensionStatus).not.toBe('checking'));
  return result;
}

async function execute(overrides: Partial<ApiTesterState> = {}) {
  const result = await setup();
  let response!: ResponseData;
  await act(async () => {
    response = await result.current.executeRequest(request(overrides));
  });
  expect(result.current.response).toEqual(response);
  expect(result.current.isLoading).toBe(false);
  return response;
}

const sentOptions = () => fetchMock.mock.calls[0][1]!;

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => new Response('ok'));
  vi.stubGlobal('fetch', fetchMock);
});

describe('direct requests', () => {
  it('sends method, query, enabled headers and fetch options', async () => {
    await execute({
      url: 'https://api.test/users?old=1',
      queryParams: [
        createKeyValueItem('page', '2'),
        createKeyValueItem('off', '1', false),
      ],
      headers: [
        createKeyValueItem('Accept', 'text/csv'),
        createKeyValueItem('X-Off', '1', false),
        createKeyValueItem('', 'x'),
      ],
      credentials: 'include',
    });
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test/users?page=2');
    expect(sentOptions()).toMatchObject({
      method: 'GET',
      headers: { Accept: 'text/csv' },
      credentials: 'include',
      redirect: 'follow',
    });
    expect(sentOptions().body).toBeUndefined();
  });

  it('does not follow redirects when that is switched off', async () => {
    await execute({ followRedirects: false });
    expect(sentOptions().redirect).toBe('manual');
  });

  it('adds the content type of the body when none is set', async () => {
    await execute({ method: 'POST', body: { kind: 'json', text: '{"a":1}' } });
    expect(sentOptions()).toMatchObject({
      headers: { 'Content-Type': 'application/json' },
      body: '{"a":1}',
    });
  });

  it('keeps a content type chosen by the user in any case', async () => {
    await execute({
      method: 'PUT',
      headers: [createKeyValueItem('content-type', 'text/csv')],
      body: { kind: 'text', text: 'a,b' },
    });
    expect(sentOptions()).toMatchObject({
      headers: { 'content-type': 'text/csv' },
      body: 'a,b',
    });
    expect(sentOptions().headers).not.toHaveProperty('Content-Type');
  });

  it('encodes enabled form fields', async () => {
    await execute({
      method: 'POST',
      body: {
        kind: 'urlencoded',
        items: [
          createKeyValueItem('name', 'a & b'),
          createKeyValueItem('off', '1', false),
          createKeyValueItem('', 'x'),
        ],
      },
    });
    expect(String(sentOptions().body)).toBe('name=a+%26+b');
    expect(sentOptions().headers).toEqual({
      'Content-Type': 'application/x-www-form-urlencoded',
    });
  });

  it('does not send form fields as JSON because of the default header', async () => {
    await execute({
      method: 'POST',
      headers: [createKeyValueItem('Content-Type', 'application/json')],
      body: { kind: 'urlencoded', items: [createKeyValueItem('a', '1')] },
    });
    expect(String(sentOptions().body)).toBe('a=1');
    expect(sentOptions().headers).toEqual({
      'Content-Type': 'application/x-www-form-urlencoded',
    });
  });

  it('removes a multipart content type without boundary in any case', async () => {
    await execute({
      method: 'POST',
      headers: [
        createKeyValueItem('content-type', 'multipart/form-data'),
        createKeyValueItem('X-A', 'b'),
      ],
      body: {
        kind: 'multipart',
        items: [{ id: '1', key: 'title', type: 'text', textValue: 'Hi' }],
      },
    });
    expect(sentOptions().headers).toEqual({ 'X-A': 'b' });
  });

  it('sends multipart fields and files and leaves the boundary to the browser', async () => {
    await execute({
      method: 'POST',
      headers: [createKeyValueItem('Content-Type', 'application/json')],
      body: {
        kind: 'multipart',
        items: [
          { id: '1', key: 'title', type: 'text', textValue: 'Hi' },
          { id: '2', key: 'empty', type: 'text' },
          {
            id: '3',
            key: 'photo',
            type: 'file',
            fileName: 'a.png',
            fileData: 'AP8Q', // 00 ff 10
            mimeType: 'image/png',
          },
          { id: '4', key: 'raw', type: 'file', fileName: 'b', fileData: 'AAAA' },
          { id: '5', key: 'not-chosen', type: 'file' },
        ],
      },
    });
    const form = sentOptions().body as FormData;
    expect([...form.keys()]).toEqual(['title', 'empty', 'photo', 'raw']);
    expect(form.get('title')).toBe('Hi');
    expect(form.get('empty')).toBe('');
    const photo = form.get('photo') as File;
    expect([photo.name, photo.type, photo.size]).toEqual(['a.png', 'image/png', 3]);
    expect((form.get('raw') as File).type).toBe('application/octet-stream');
    expect(sentOptions().headers).toEqual({});
  });

  it('never sends a body with GET', async () => {
    await execute({ body: { kind: 'text', text: 'left over' } });
    expect(sentOptions().body).toBeUndefined();
  });

  it('returns status, headers and text of an HTTP error response', async () => {
    fetchMock.mockResolvedValue(
      new Response('{"error":"gone"}', {
        status: 410,
        statusText: 'Gone',
        headers: { 'Content-Type': 'application/json', 'X-Trace': 't1' },
      })
    );
    const response = await execute();
    expect(response).toMatchObject({
      ok: false,
      status: 410,
      statusText: 'Gone',
      headers: { 'content-type': 'application/json', 'x-trace': 't1' },
      body: { kind: 'text', data: '{"error":"gone"}' },
      method: 'cors',
    });
    expect(response.error).toBeUndefined();
    expect(response.timingMs).toBeGreaterThanOrEqual(0);
  });

  it('returns binary data byte for byte as base64', async () => {
    fetchMock.mockResolvedValue(
      new Response(new Uint8Array([0, 255, 16]), {
        headers: { 'Content-Type': 'image/png' },
      })
    );
    expect((await execute()).body).toEqual({ kind: 'base64', data: 'AP8Q' });
  });

  it.each([
    'application/yaml',
    'application/x-yaml; charset=utf-8',
    'application/javascript',
    'Application/JSON',
    'image/svg+xml',
    'application/x-ndjson',
    'application/x-amz-json-1.1',
    'application/x-www-form-urlencoded',
    'text/csv',
  ])('reads %s as text', async (type) => {
    fetchMock.mockResolvedValue(
      new Response('a: 한', { headers: { 'Content-Type': type } })
    );
    expect((await execute()).body).toEqual({ kind: 'text', data: 'a: 한' });
  });

  it.each([
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.oasis.opendocument.text',
    'application/vnd.sun.xml.writer',
    'application/pdf; name="text.json"',
    'application/octet-stream',
  ])('keeps %s as binary data', async (type) => {
    fetchMock.mockResolvedValue(
      new Response(new Uint8Array([0, 255, 16]), { headers: { 'Content-Type': type } })
    );
    expect((await execute()).body).toEqual({ kind: 'base64', data: 'AP8Q' });
  });

  it.each([
    [new TypeError('Failed to fetch'), 'CORS_ERROR', /CORS restrictions/],
    [
      new TypeError('NetworkError when attempting to fetch resource.'),
      'CORS_ERROR',
      /CORS restrictions/,
    ],
    [new Error('Invalid name'), 'NETWORK_ERROR', /^Invalid name$/],
    ['odd failure', 'UNKNOWN_ERROR', /unknown error/i],
  ])('explains the failure %s', async (failure, code, message) => {
    fetchMock.mockRejectedValue(failure);
    const response = await execute();
    expect(response).toMatchObject({ ok: false, method: 'cors', error: { code } });
    expect(response.error!.message).toMatch(message);
    expect(response.status).toBeUndefined();
  });
});

describe('stopping a request', () => {
  /** A server that never answers; the promise rejects when aborted. */
  const hang = () =>
    fetchMock.mockImplementation(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options!.signal!.addEventListener('abort', () =>
            reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
          );
        })
    );

  it('aborts after the configured timeout', async () => {
    const result = await setup();
    vi.useFakeTimers();
    hang();
    let pending!: Promise<ResponseData>;
    act(() => {
      pending = result.current.executeRequest(request({ timeoutMs: 5000 }));
    });
    expect(result.current.isLoading).toBe(true);

    await act(() => vi.advanceTimersByTimeAsync(4999));
    expect(sentOptions().signal!.aborted).toBe(false);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(sentOptions().signal!.aborted).toBe(true);
    expect((await pending).error).toEqual({
      code: 'TIMEOUT',
      message: 'Request timeout after 5000ms',
      timeoutMs: 5000,
    });
    expect(result.current.isLoading).toBe(false);
  });

  it('aborts the running request when the user cancels', async () => {
    const result = await setup();
    hang();
    let pending!: Promise<ResponseData>;
    act(() => {
      pending = result.current.executeRequest(request());
    });
    await act(async () => {
      result.current.cancelRequest();
      await pending;
    });
    expect((await pending).error).toEqual({
      code: 'CANCELLED',
      message: 'Request cancelled',
    });
    expect(sentOptions().signal!.aborted).toBe(true);
    expect(result.current.isLoading).toBe(false);
  });

  describe.each(['text/plain', 'image/png'])('while a %s body is read', (type) => {
    /** A server that sends the headers and the start of the body, then stalls */
    const stall = () =>
      fetchMock.mockImplementation(
        async (_url, options) =>
          new Response(
            new ReadableStream({
              start(stream) {
                stream.enqueue(new Uint8Array([65]));
                options!.signal!.addEventListener('abort', () =>
                  stream.error(Object.assign(new Error('aborted'), { name: 'AbortError' }))
                );
              },
            }),
            { headers: { 'Content-Type': type } }
          )
      );
    const start = async () => {
      const result = await setup();
      vi.useFakeTimers();
      stall();
      let pending!: Promise<ResponseData>;
      act(() => {
        pending = result.current.executeRequest(request({ timeoutMs: 5000 }));
      });
      await act(() => vi.advanceTimersByTimeAsync(4999));
      expect(sentOptions().signal!.aborted).toBe(false);
      expect(result.current.isLoading).toBe(true);
      return { result, pending };
    };

    it('reports a timeout when the body stalls', async () => {
      const { result, pending } = await start();
      await act(() => vi.advanceTimersByTimeAsync(1));
      expect(sentOptions().signal!.aborted).toBe(true);
      expect((await pending).error).toEqual({
        code: 'TIMEOUT',
        message: 'Request timeout after 5000ms',
        timeoutMs: 5000,
      });
      expect(result.current.response?.error?.code).toBe('TIMEOUT');
      expect(result.current.isLoading).toBe(false);
    });

    it('reports a cancellation when the user cancels', async () => {
      const { result, pending } = await start();
      await act(async () => {
        result.current.cancelRequest();
        await pending;
      });
      expect((await pending).error).toEqual({
        code: 'CANCELLED',
        message: 'Request cancelled',
      });
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('stops the timeout once the body has arrived', async () => {
    const result = await setup();
    vi.useFakeTimers();
    await act(() => result.current.executeRequest(request({ timeoutMs: 5000 })));
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(sentOptions().signal!.aborted).toBe(false);
    expect(result.current.response?.status).toBe(200);
  });

  it('does nothing when there is no request to cancel', async () => {
    const result = await setup();
    act(() => result.current.cancelRequest());
    expect(result.current.isLoading).toBe(false);
    expect(result.current.response).toBeNull();
  });

  it('forgets the response when it is cleared', async () => {
    const result = await setup();
    await act(() => result.current.executeRequest(request()));
    expect(result.current.response).not.toBeNull();
    act(() => result.current.clearResponse());
    expect(result.current.response).toBeNull();
  });

  it('stops loading when a request cannot be started', async () => {
    const result = await setup();
    // randomUUID is missing on pages served without HTTPS
    vi.spyOn(crypto, 'randomUUID').mockImplementation(() => {
      throw new Error('not available');
    });
    await act(async () => {
      await expect(result.current.executeRequest(request())).rejects.toThrow(
        'not available'
      );
    });
    expect(result.current.isLoading).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('requests through the extension', () => {
  type Message = { type: string; payload?: unknown };

  function installExtension(replies: Record<string, unknown>) {
    const sent: Message[] = [];
    vi.stubGlobal('chrome', {
      runtime: {
        sendMessage: (
          _id: string,
          message: Message,
          callback: (response: unknown) => void
        ) => {
          if (message.type !== 'PING') sent.push(message);
          const reply = { PING: { type: 'PONG' }, ...replies }[message.type];
          if (reply instanceof Error || typeof reply === 'string') throw reply;
          callback(reply);
        },
      },
    });
    return sent;
  }
  const permission = (granted: boolean) => ({
    type: 'PERMISSION_STATUS',
    payload: { granted, origin: 'https://api.test' },
  });
  const answer = { id: 'r', ok: true, status: 200, body: { kind: 'text', data: 'hi' } };
  const extension = { selectedMode: 'extension' as const };

  it('sends the request without using fetch', async () => {
    const sent = installExtension({
      CHECK_PERMISSION: permission(true),
      EXECUTE_REQUEST: { type: 'RESPONSE', payload: answer },
    });
    const response = await execute({
      ...extension,
      method: 'POST',
      queryParams: [createKeyValueItem('a', '1')],
      headers: [createKeyValueItem('X-A', 'b', false)],
      body: { kind: 'text', text: 'body' },
      includeCookies: true,
      followRedirects: false,
      credentials: 'same-origin',
    });
    expect(response).toEqual({ ...answer, method: 'extension' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sent.map((message) => message.type)).toEqual([
      'CHECK_PERMISSION',
      'EXECUTE_REQUEST',
    ]);
    expect(sent[0].payload).toEqual({ origin: 'https://api.test' });
    expect(sent[1].payload as RequestSpec).toMatchObject({
      method: 'POST',
      url: 'https://api.test/users?a=1',
      headers: [
        { key: 'X-A', value: 'b', enabled: false },
        { key: 'Content-Type', value: 'text/plain', enabled: true },
      ],
      body: { kind: 'text', text: 'body' },
      options: {
        timeoutMs: 5000,
        redirect: 'manual',
        credentials: 'omit',
        includeCookies: true,
      },
    });
  });

  const typeRow = {
    key: 'Content-Type',
    value: 'application/x-www-form-urlencoded',
    enabled: true,
  };
  it.each<[ApiTesterState['body'], object[]]>([
    [{ kind: 'urlencoded', items: [createKeyValueItem('a', '1')] }, [typeRow]],
    [
      { kind: 'multipart', items: [{ id: '1', key: 'a', type: 'text', textValue: '1' }] },
      [],
    ],
  ])('does not label the body %o as JSON', async (body, typeRows) => {
    const sent = installExtension({
      CHECK_PERMISSION: permission(true),
      EXECUTE_REQUEST: { type: 'RESPONSE', payload: answer },
    });
    await execute({
      ...extension,
      method: 'POST',
      headers: [
        createKeyValueItem('Content-Type', 'application/json'),
        createKeyValueItem('X-A', 'b'),
      ],
      body,
    });
    expect((sent[1].payload as RequestSpec).headers).toEqual([
      ...typeRows,
      { key: 'X-A', value: 'b', enabled: true },
    ]);
  });

  it.each<[string, ApiTesterState['body'], string | undefined]>([
    ['JSON', { kind: 'json', text: '{}' }, 'application/json'],
    [
      'form',
      { kind: 'urlencoded', items: [createKeyValueItem('a', '1')] },
      'application/x-www-form-urlencoded',
    ],
    // Only the browser knows the boundary of the parts
    ['multipart', { kind: 'multipart', items: [] }, undefined],
    ['no', { kind: 'none' }, undefined],
  ])('names the type of a %s body when no header does', async (_name, body, type) => {
    const sent = installExtension({
      CHECK_PERMISSION: permission(true),
      EXECUTE_REQUEST: { type: 'RESPONSE', payload: answer },
    });
    await execute({ ...extension, method: 'POST', headers: [], body });
    expect((sent[1].payload as RequestSpec).headers).toEqual(
      type ? [{ key: 'Content-Type', value: type, enabled: true }] : []
    );
  });

  it('leaves out disabled form fields, which extension 1.0.5 would send', async () => {
    const sent = installExtension({
      CHECK_PERMISSION: permission(true),
      EXECUTE_REQUEST: { type: 'RESPONSE', payload: answer },
    });
    await execute({
      ...extension,
      method: 'POST',
      body: {
        kind: 'urlencoded',
        items: [
          createKeyValueItem('on', '1'),
          createKeyValueItem('off', '2', false),
          createKeyValueItem('', '3'),
        ],
      },
    });
    expect((sent[1].payload as RequestSpec).body).toMatchObject({
      kind: 'urlencoded',
      items: [{ key: 'on', value: '1', enabled: true }],
    });
  });

  describe('cancelling', () => {
    const CANCELLED = { code: 'CANCELLED', message: 'Request cancelled' };

    /** Extension whose answers to one message type arrive when told to */
    function holdAnswers(type: string) {
      const answers: Array<(response: unknown) => void> = [];
      const sent: Message[] = [];
      vi.stubGlobal('chrome', {
        runtime: {
          sendMessage: (
            _id: string,
            message: Message,
            callback: (response: unknown) => void
          ) => {
            if (message.type !== 'PING') sent.push(message);
            if (message.type === type) return void answers.push(callback);
            const replies: Record<string, unknown> = {
              PING: { type: 'PONG' },
              CHECK_PERMISSION: permission(type !== 'REQUEST_PERMISSION'),
            };
            callback(
              replies[message.type] ?? {
                type: 'ERROR',
                error: { code: 'UNKNOWN_MESSAGE_TYPE', message: 'Unknown' },
              }
            );
          },
        },
      });
      const types = () => sent.map((message) => message.type);
      return { answers, sent, types };
    }
    const start = (result: Awaited<ReturnType<typeof setup>>) => {
      let pending!: Promise<ResponseData>;
      act(() => {
        pending = result.current.executeRequest(request(extension));
      });
      return pending;
    };

    it('stops the request in the extension and keeps the next one', async () => {
      const { answers, sent } = holdAnswers('EXECUTE_REQUEST');
      const result = await setup();
      const first = start(result);
      await waitFor(() => expect(answers).toHaveLength(1));

      // The next request starts before the cancelled one has ended
      act(() => result.current.cancelRequest());
      const second = start(result);
      expect((await first).error).toEqual(CANCELLED);
      await waitFor(() => expect(answers).toHaveLength(2));
      expect(result.current.isLoading).toBe(true);
      expect(result.current.response).toBeNull();
      const cancelMessage = sent.find(({ type }) => type === 'CANCEL_REQUEST');
      const request = sent.find(({ type }) => type === 'EXECUTE_REQUEST');
      expect(cancelMessage!.payload).toEqual({ id: (request!.payload as RequestSpec).id });

      await act(async () => {
        answers[0]({ type: 'RESPONSE', payload: { ...answer, status: 500 } });
        answers[1]({ type: 'RESPONSE', payload: answer });
        await second;
      });
      expect(result.current.response?.status).toBe(200);
      expect(result.current.isLoading).toBe(false);
    });

    it.each(['CHECK_PERMISSION', 'REQUEST_PERMISSION'])(
      'sends nothing when cancelled during %s',
      async (step) => {
        const { answers, types } = holdAnswers(step);
        const result = await setup();
        const pending = start(result);
        await waitFor(() => expect(answers).toHaveLength(1));
        await act(async () => {
          result.current.cancelRequest();
          await pending;
        });
        expect(result.current.response?.error).toEqual(CANCELLED);
        await act(async () => answers[0](permission(true)));
        expect(types()).not.toContain('EXECUTE_REQUEST');
      }
    );

    it.each([
      ['the tool', (view: { unmount: () => void }) => view.unmount()],
      ['the page', () => window.dispatchEvent(new Event('pagehide'))],
    ])('stops the request when the user leaves %s', async (_name, leave) => {
      const { answers, types } = holdAnswers('EXECUTE_REQUEST');
      const view = renderHook(() => useRequestExecutor());
      await waitFor(() => expect(view.result.current.extensionStatus).toBe('connected'));
      const pending = start(view.result);
      await waitFor(() => expect(answers).toHaveLength(1));
      await act(async () => {
        leave(view);
        await pending;
      });
      expect(types().at(-1)).toBe('CANCEL_REQUEST');
    });
  });

  it('asks for permission first when the origin is new', async () => {
    const sent = installExtension({
      CHECK_PERMISSION: permission(false),
      REQUEST_PERMISSION: permission(true),
      EXECUTE_REQUEST: { type: 'RESPONSE', payload: answer },
    });
    const response = await execute({ ...extension, credentials: 'include' });
    expect(response.status).toBe(200);
    expect(sent.map((message) => message.type)).toEqual([
      'CHECK_PERMISSION',
      'REQUEST_PERMISSION',
      'EXECUTE_REQUEST',
    ]);
    expect((sent[2].payload as RequestSpec).options).toMatchObject({
      redirect: 'follow',
      credentials: 'include',
    });
  });

  it('reads text that the extension returned as binary data', async () => {
    const reply = (type: string) => ({
      type: 'RESPONSE',
      payload: {
        ...answer,
        headers: { 'content-type': type },
        body: { kind: 'base64', data: 'YTog7ZWc' }, // UTF-8 of "a: 한"
      },
    });
    installExtension({
      CHECK_PERMISSION: permission(true),
      EXECUTE_REQUEST: reply('application/yaml'),
    });
    expect((await execute(extension)).body).toEqual({ kind: 'text', data: 'a: 한' });

    installExtension({
      CHECK_PERMISSION: permission(true),
      EXECUTE_REQUEST: reply('application/pdf'),
    });
    expect((await execute(extension)).body).toEqual({
      kind: 'base64',
      data: 'YTog7ZWc',
    });
  });

  it('does not send the request when permission is refused', async () => {
    const sent = installExtension({
      CHECK_PERMISSION: permission(false),
      REQUEST_PERMISSION: permission(false),
    });
    const response = await execute(extension);
    expect(response).toMatchObject({
      ok: false,
      method: 'extension',
      error: { code: 'PERMISSION_DENIED', origin: 'https://api.test' },
    });
    expect(response.error!.message).toContain('https://api.test');
    expect(sent.map((message) => message.type)).not.toContain('EXECUTE_REQUEST');
  });

  it('reports extension errors with the request that caused them', async () => {
    installExtension({
      CHECK_PERMISSION: permission(true),
      EXECUTE_REQUEST: {
        type: 'ERROR',
        error: { code: 'NETWORK_ERROR', message: 'DNS failed' },
      },
    });
    const { error } = await execute({
      ...extension,
      method: 'PATCH',
      headers: [
        createKeyValueItem('X-A', '1'),
        createKeyValueItem('X-B', '2'),
        createKeyValueItem('X-Off', '3', false),
      ],
    });
    expect(error).toMatchObject({ code: 'NETWORK_ERROR', message: 'DNS failed' });
    expect(error!.details).toContain('Error Code: NETWORK_ERROR');
    expect(error!.details).toContain('URL: https://api.test/users');
    expect(error!.details).toContain('Method: PATCH');
    expect(error!.details).toContain('Headers: X-A: 1, X-B: 2');
    expect(error!.details).not.toContain('X-Off');
  });

  it.each([
    ['answers', { type: 'RESPONSE', payload: { ...answer, body: { kind: 'text', data: 's3cret' } } }],
    ['reports an error', { type: 'ERROR', error: { code: 'INVALID_URL', message: 'Invalid URL: s3cret' } }],
    ['cannot be reached', new Error('s3cret')],
  ])('keeps request and response out of the console when the extension %s', async (_name, reply) => {
    const logs = (['log', 'info', 'debug', 'warn', 'error'] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => {})
    );
    const sent = installExtension({
      CHECK_PERMISSION: permission(false),
      REQUEST_PERMISSION: permission(true),
      EXECUTE_REQUEST: reply,
    });
    await execute({
      ...extension,
      method: 'POST',
      url: 'https://api.test/s3cret',
      headers: [createKeyValueItem('Authorization', 's3cret')],
      body: { kind: 'text', text: 's3cret' },
    });
    expect(JSON.stringify(sent)).toContain('s3cret');
    const written = logs.flatMap((log) => log.mock.calls.flat());
    expect(written.map((value) => (value instanceof Error ? value.stack : JSON.stringify(value))).join()).not.toContain('s3cret');
  });

  it('uses a general error code when the browser API fails', async () => {
    installExtension({
      CHECK_PERMISSION: permission(true),
      EXECUTE_REQUEST: new Error('Port closed'),
    });
    const { error } = await execute(extension);
    expect(error).toMatchObject({ code: 'EXTENSION_ERROR', message: 'Port closed' });
    expect(error!.details).toContain('Error: Port closed');
    expect(error!.details).toContain('Stack Trace:');
    expect(error!.details).toContain('Headers: (none)');
  });

  it('handles failures that are not Error objects', async () => {
    installExtension({
      CHECK_PERMISSION: permission(true),
      EXECUTE_REQUEST: 'odd failure',
    });
    const { error } = await execute(extension);
    expect(error).toMatchObject({
      code: 'EXTENSION_ERROR',
      message: 'Extension request failed',
    });
    expect(error!.details).not.toContain('Stack Trace:');
  });
});
