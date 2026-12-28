import type {
  ExtensionResponse,
  RequestSpec,
  ResponseSpec,
} from '@yowu-devtools/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeChrome, type FakeChrome } from './test/fakeChrome';

const API = 'https://api.test';
const version = '1.0.0';
const BYTES = new Uint8Array([0x50, 0x4b, 0, 255, 16]);

let extension: FakeChrome;
let nextId = 0;

/** Starts the service worker the way Chrome does */
async function start(options?: Parameters<typeof createFakeChrome>[0]) {
  extension = createFakeChrome(options ?? { origins: [API] });
  vi.stubGlobal('chrome', extension.chrome);
  vi.resetModules();
  await import('./service-worker');
}

const request = (overrides: Partial<RequestSpec> = {}): RequestSpec => ({
  id: `request-${nextId++}`,
  method: 'GET',
  url: `${API}/users`,
  headers: [],
  body: { kind: 'none' },
  ...overrides,
  options: {
    timeoutMs: 5000,
    redirect: 'follow',
    credentials: 'omit',
    ...overrides.options,
  },
});

async function execute(overrides: Partial<RequestSpec> = {}): Promise<ResponseSpec> {
  const response = await extension.send({
    type: 'EXECUTE_REQUEST',
    version,
    payload: request(overrides),
  });
  if (response.type !== 'RESPONSE') throw new Error(`Got ${response.type}`);
  return response.payload;
}

const cancel = (id: string) =>
  extension.send({ type: 'CANCEL_REQUEST', version, payload: { id } });

const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const sent = () => fetchMock.mock.lastCall![1];

/** A server that answers when told to; like fetch, it fails when aborted */
function holdResponses() {
  const answers = new Map<string, () => void>();
  fetchMock.mockImplementation(
    (url, { signal }) =>
      new Promise((resolve, reject) => {
        const fail = () => reject(signal!.reason);
        if (signal!.aborted) fail();
        signal!.addEventListener('abort', fail);
        answers.set(url, () => resolve(new Response('ok')));
      })
  );
  return {
    arrived: (url: string) => vi.waitFor(() => expect(answers.has(url)).toBe(true)),
    answer: (url: string) => answers.get(url)!(),
  };
}

/** Sends the headers at once and never finishes the body */
const stallBody = () =>
  fetchMock.mockImplementation(
    async (_url, { signal }) =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('partial'));
            signal!.addEventListener('abort', () => controller.error(signal!.reason));
          },
        })
      )
  );

const logs = () =>
  JSON.stringify(
    [console.log, console.warn, console.error].flatMap((log) =>
      vi.mocked(log).mock.calls.flat().map((part) =>
        part instanceof Error ? `${part.message} ${part.stack}` : part
      )
    )
  );

beforeEach(async () => {
  for (const method of ['log', 'warn', 'error'] as const) {
    vi.spyOn(console, method).mockImplementation(() => {});
  }
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => new Response('ok'));
  vi.stubGlobal('fetch', fetchMock);
  await start();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('messages', () => {
  it('answers a ping', async () => {
    expect(await extension.send({ type: 'PING', version })).toEqual({
      type: 'PONG',
      version: '1.0.0',
    });
  });

  it('advertises that requests can be cancelled', async () => {
    expect(await extension.send({ type: 'HANDSHAKE', version })).toEqual({
      type: 'HANDSHAKE_ACK',
      version: '1.0.0',
      features: ['EXECUTE_REQUEST', 'PERMISSION_MANAGEMENT', 'CANCEL_REQUEST'],
      extensionId: 'extension-id',
    });
  });

  it('refuses unknown messages', async () => {
    expect(await extension.send({ type: 'SELF_DESTRUCT', version })).toMatchObject({
      type: 'ERROR',
      error: { code: 'UNKNOWN_MESSAGE_TYPE' },
    });
  });

  it('answers a damaged message with an error', async () => {
    expect(await extension.send({ type: 'EXECUTE_REQUEST', version })).toMatchObject({
      type: 'ERROR',
      error: { code: 'NETWORK_ERROR' },
    });
  });

  it.each(['https://tools.yowu.dev', 'http://localhost:5173'])(
    'accepts messages from %s',
    async (origin) => {
      const response = await extension.send({ type: 'PING', version }, origin);
      expect(response.type).toBe('PONG');
    }
  );

  it.each([
    'https://tools.yowu.dev.evil.test',
    'http://localhost:51730',
    'http://tools.yowu.dev',
    'null',
    '',
  ])('refuses messages from the origin "%s"', async (origin) => {
    expect(await extension.send({ type: 'PING', version }, origin)).toMatchObject({
      type: 'ERROR',
      error: { code: 'ORIGIN_NOT_ALLOWED' },
    });
  });

  it('opens the settings when the icon is clicked', () => {
    extension.clickIcon();
    expect(extension.chrome.runtime.openOptionsPage).toHaveBeenCalledOnce();
  });
});

describe('permissions', () => {
  const ask = (type: string, origin = 'https://v1.api.example.com') =>
    extension.send({ type, version, payload: { origin } });

  it('reports whether an origin is granted', async () => {
    expect(await ask('CHECK_PERMISSION', API)).toEqual({
      type: 'PERMISSION_STATUS',
      payload: { granted: true, origin: API },
    });
    expect(await ask('CHECK_PERMISSION')).toMatchObject({ payload: { granted: false } });
  });

  it('asks for the origin and its parent domains without changing any requests', async () => {
    extension.chrome.declarativeNetRequest.updateDynamicRules.mockClear();
    expect(await ask('REQUEST_PERMISSION')).toEqual({
      type: 'PERMISSION_STATUS',
      payload: { granted: true, origin: 'https://v1.api.example.com' },
    });
    expect(extension.chrome.permissions.request).toHaveBeenCalledWith({
      origins: [
        'https://v1.api.example.com/*',
        'https://*.api.example.com/*',
        'https://*.example.com/*',
      ],
    });
    expect(
      extension.chrome.declarativeNetRequest.updateDynamicRules
    ).not.toHaveBeenCalled();
  });

  it.each([
    ['the user declines', async () => false],
    [
      'Chrome refuses to ask',
      async () => {
        throw new Error('This function must be called during a user gesture');
      },
    ],
  ])('reports an error when %s', async (_name, respond) => {
    extension.chrome.permissions.request.mockImplementation(respond as never);
    expect(await ask('REQUEST_PERMISSION')).toMatchObject({
      type: 'ERROR',
      error: { code: 'PERMISSION_REQUEST_FAILED' },
    });
  });

  it('lists and revokes granted origins', async () => {
    extension.granted.add('<all_urls>');
    expect(await extension.send({ type: 'GET_GRANTED_ORIGINS', version })).toEqual({
      type: 'GRANTED_ORIGINS',
      payload: { origins: [API] },
    });
    expect(await ask('REVOKE_PERMISSION', API)).toEqual({
      type: 'PERMISSION_REVOKED',
      payload: { origin: API, success: true },
    });
    expect(await ask('CHECK_PERMISSION', API)).toMatchObject({
      payload: { granted: false },
    });
  });

  it('lists nothing when Chrome reports no origins', async () => {
    extension.chrome.permissions.getAll.mockResolvedValue({});
    expect(await extension.send({ type: 'GET_GRANTED_ORIGINS', version })).toMatchObject({
      payload: { origins: [] },
    });
  });

  it('treats a failing permission API as nothing granted', async () => {
    const failure = async () => {
      throw new Error('Invalid value for origin pattern');
    };
    const { contains, remove, getAll } = extension.chrome.permissions;
    [contains, remove, getAll].forEach((mock) => mock.mockImplementation(failure));
    expect(await ask('CHECK_PERMISSION')).toMatchObject({ payload: { granted: false } });
    expect(await ask('REVOKE_PERMISSION')).toMatchObject({ payload: { success: false } });
    expect(await extension.send({ type: 'GET_GRANTED_ORIGINS', version })).toMatchObject({
      payload: { origins: [] },
    });
  });
});

describe('sending requests', () => {
  it('passes on method, enabled headers and options', async () => {
    await execute({
      method: 'patch',
      headers: [
        { key: ' X-A ', value: '1', enabled: true },
        { key: 'X-Off', value: '1', enabled: false },
        { key: 'X-Old', value: '1' } as RequestSpec['headers'][number],
        { key: ' ', value: '1', enabled: true },
        { key: 'content-length', value: '1', enabled: true },
      ],
      body: { kind: 'json', text: '{"a":1}' },
      options: { timeoutMs: 5000, redirect: 'manual', credentials: 'omit' },
    });
    expect(fetchMock.mock.lastCall![0]).toBe(`${API}/users`);
    expect(sent()).toMatchObject({
      method: 'PATCH',
      headers: { 'X-A': '1', 'X-Old': '1' },
      body: '{"a":1}',
      redirect: 'manual',
      credentials: 'omit',
    });
  });

  it('never answers from the browser cache', async () => {
    await execute();
    expect(sent().cache).toBe('no-store');
  });

  it('includes cookies when asked', async () => {
    await execute({
      options: {
        timeoutMs: 5000,
        redirect: 'follow',
        credentials: 'omit',
        includeCookies: true,
      },
    });
    expect(sent().credentials).toBe('include');
  });

  it.each(['GET', 'HEAD'])('sends no body with %s', async (method) => {
    await execute({ method, body: { kind: 'text', text: 'left over' } });
    expect(sent().body).toBeUndefined();
  });

  it('sends only enabled form fields', async () => {
    await execute({
      method: 'POST',
      body: {
        kind: 'urlencoded',
        items: [
          { key: 'on', value: 'a & b', enabled: true },
          { key: 'off', value: '1', enabled: false },
          { key: 'old-version', value: '2' },
          { key: '', value: 'nameless', enabled: true },
        ],
      },
    });
    expect(String(sent().body)).toBe('on=a+%26+b&old-version=2');
  });

  it('sends only enabled multipart fields and files', async () => {
    await execute({
      method: 'POST',
      body: {
        kind: 'multipart',
        items: [
          { key: 'title', type: 'text', textValue: 'Hi' },
          { key: 'empty', type: 'text', enabled: true },
          { key: 'off', type: 'text', textValue: '1', enabled: false },
          {
            key: 'photo',
            type: 'file',
            fileData: 'AP8Q', // 00 ff 10
            fileName: 'a.png',
            mimeType: 'image/png',
          },
          { key: 'raw', type: 'file', fileData: 'AAAA' },
          { key: 'off-file', type: 'file', fileData: 'AAAA', enabled: false },
          { key: 'not-chosen', type: 'file' },
        ],
      },
    });
    const form = sent().body as FormData;
    expect([...form.keys()]).toEqual(['title', 'empty', 'photo', 'raw']);
    expect([form.get('title'), form.get('empty')]).toEqual(['Hi', '']);
    const photo = form.get('photo') as File;
    expect([photo.name, photo.type]).toEqual(['a.png', 'image/png']);
    expect([...new Uint8Array(await photo.arrayBuffer())]).toEqual([0, 255, 16]);
    const raw = form.get('raw') as File;
    expect([raw.name, raw.type]).toEqual(['file', 'application/octet-stream']);
  });

  it.each([
    ['an invalid URL', { url: 'not a url' }, 'INVALID_URL'],
    ['an unknown method', { method: 'BREW' }, 'INVALID_MESSAGE'],
    ['an origin without permission', { url: 'https://other.test/' }, 'PERMISSION_DENIED'],
  ])('refuses %s and leaves no rule behind', async (_name, overrides, code) => {
    expect(await execute(overrides)).toMatchObject({ ok: false, error: { code } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(extension.activeDomains()).toEqual([]);
  });
});

describe('reading responses', () => {
  const respond = (contentType: string | null) =>
    fetchMock.mockResolvedValue(
      new Response(BYTES, { headers: contentType ? { 'Content-Type': contentType } : {} })
    );

  it('returns status, headers and time', async () => {
    fetchMock.mockResolvedValue(
      new Response('{"error":"gone"}', {
        status: 410,
        statusText: 'Gone',
        headers: { 'Content-Type': 'application/json', 'X-Trace': 't1' },
      })
    );
    const response = await execute({ id: 'mine' });
    expect(response).toEqual({
      id: 'mine',
      ok: false,
      status: 410,
      statusText: 'Gone',
      headers: { 'content-type': 'application/json', 'x-trace': 't1' },
      body: { kind: 'text', data: '{"error":"gone"}' },
      timingMs: expect.any(Number),
    });
  });

  it.each([
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.oasis.opendocument.text',
    'application/vnd.sun.xml.writer',
    'application/pdf; name="text.json"',
    'application/octet-stream',
    null,
  ])('returns %s byte for byte', async (contentType) => {
    respond(contentType);
    // 50 4b 00 ff 10
    expect((await execute()).body).toEqual({ kind: 'base64', data: 'UEsA/xA=' });
  });

  it.each([
    'text/csv',
    'Application/JSON; charset=utf-8',
    'application/problem+json',
    'image/svg+xml',
    'application/x-yaml',
    'application/javascript',
    'application/x-www-form-urlencoded',
  ])('returns %s as text', async (contentType) => {
    fetchMock.mockResolvedValue(
      new Response('a: 한', { headers: { 'Content-Type': contentType } })
    );
    expect((await execute()).body).toEqual({ kind: 'text', data: 'a: 한' });
  });
});

describe('stopping requests', () => {
  const options = { timeoutMs: 20, redirect: 'follow', credentials: 'omit' } as const;

  it('reports a timeout when no answer arrives', async () => {
    holdResponses();
    expect(await execute({ options })).toMatchObject({
      ok: false,
      error: { code: 'TIMEOUT', message: 'Request timeout after 20ms' },
    });
    expect(extension.activeDomains()).toEqual([]);
  });

  it('reports a timeout when the body stalls', async () => {
    stallBody();
    expect(await execute({ options })).toMatchObject({
      ok: false,
      error: { code: 'TIMEOUT' },
    });
    expect(extension.activeDomains()).toEqual([]);
  });

  it('cancels only the request with the given ID', async () => {
    const server = holdResponses();
    const first = execute({ id: 'first', url: `${API}/1` });
    const second = execute({ id: 'second', url: `${API}/2` });
    await Promise.all([server.arrived(`${API}/1`), server.arrived(`${API}/2`)]);

    expect(await cancel('first')).toEqual({
      type: 'REQUEST_CANCELLED',
      payload: { id: 'first', cancelled: true },
    });
    expect(await first).toMatchObject({
      id: 'first',
      ok: false,
      error: { code: 'CANCELLED' },
    });
    expect(fetchMock.mock.calls.map(([, init]) => init.signal!.aborted)).toEqual([
      true,
      false,
    ]);
    server.answer(`${API}/2`);
    expect(await second).toMatchObject({ id: 'second', ok: true });
  });

  it('cancels while the body is loading', async () => {
    stallBody();
    const running = execute({ id: 'slow' });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await cancel('slow');
    expect((await running).error?.code).toBe('CANCELLED');
  });

  it('sends nothing when cancelled before the request has started', async () => {
    const running = execute({ id: 'early' });
    await cancel('early');
    expect((await running).error?.code).toBe('CANCELLED');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(extension.activeDomains()).toEqual([]);
  });

  it('has nothing to cancel once a request has finished', async () => {
    await execute({ id: 'done' });
    expect(await cancel('done')).toEqual({
      type: 'REQUEST_CANCELLED',
      payload: { id: 'done', cancelled: false },
    });
  });

  it('reports other failures as network errors', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await execute()).toMatchObject({
      ok: false,
      error: { code: 'NETWORK_ERROR', message: 'Failed to fetch' },
    });
    fetchMock.mockRejectedValue('odd failure');
    expect((await execute()).error?.message).toBe('Unknown error');
    expect(extension.activeDomains()).toEqual([]);
  });
});

describe('header rules', () => {
  it('changes only requests to the target domain, only while one is running', async () => {
    const server = holdResponses();
    const running = execute();
    await server.arrived(`${API}/users`);
    const [rule] = extension.activeRules.values();
    expect(rule.condition.requestDomains).toEqual(['api.test']);
    expect(rule.action.requestHeaders).toEqual([
      { header: 'origin', operation: 'remove' },
      { header: 'sec-fetch-site', operation: 'set', value: 'none' },
      { header: 'sec-fetch-mode', operation: 'set', value: 'cors' },
    ]);
    server.answer(`${API}/users`);
    await running;
    expect(extension.activeDomains()).toEqual([]);
  });

  it('keeps the rule until the last request to the domain ends', async () => {
    const server = holdResponses();
    const first = execute({ url: `${API}/1` });
    const second = execute({ url: `${API}/2` });
    await Promise.all([server.arrived(`${API}/1`), server.arrived(`${API}/2`)]);
    server.answer(`${API}/1`);
    await first;
    expect(extension.activeDomains()).toEqual(['api.test']);
    server.answer(`${API}/2`);
    await second;
    expect(extension.activeDomains()).toEqual([]);
  });

  it('has a rule for a request that starts while the previous one is ending', async () => {
    const { updateDynamicRules } = extension.chrome.declarativeNetRequest;
    const domainsWhenSent: string[][] = [];
    fetchMock.mockImplementation(async () => {
      domainsWhenSent.push(extension.activeDomains());
      return new Response('ok');
    });
    const update = updateDynamicRules.getMockImplementation()!;
    let second: Promise<ResponseSpec> | undefined;
    updateDynamicRules.mockImplementation((change) => {
      if (!change.addRules) second ??= execute();
      return update(change);
    });
    await execute();
    await second;
    expect(domainsWhenSent).toEqual([['api.test'], ['api.test']]);
    expect(extension.activeDomains()).toEqual([]);
  });

  it('gives every host its own rule', async () => {
    // Both names have the same Java-style string hash
    const urls = ['https://an.test/', 'https://c0.test/'];
    await start({ origins: ['https://an.test', 'https://c0.test'] });
    const server = holdResponses();
    const running = urls.map((url) => execute({ url }));
    await Promise.all(urls.map(server.arrived));
    expect(extension.activeDomains().sort()).toEqual(['an.test', 'c0.test']);
    server.answer(urls[0]);
    await running[0];
    expect(extension.activeDomains()).toEqual(['c0.test']);
    server.answer(urls[1]);
    await running[1];
    expect(extension.activeDomains()).toEqual([]);
  });

  it('keeps the rule of a running request when a permission is revoked', async () => {
    const server = holdResponses();
    const running = execute();
    await server.arrived(`${API}/users`);
    await extension.send({
      type: 'REVOKE_PERMISSION',
      version,
      payload: { origin: API },
    });
    expect(extension.activeDomains()).toEqual(['api.test']);
    server.answer(`${API}/users`);
    await running;
    expect(extension.activeDomains()).toEqual([]);
  });

  it('removes rules left by an earlier session, but not the one of a new request', async () => {
    const stale = {
      id: 1000,
      condition: { requestDomains: ['stale.test'] },
    } as unknown as chrome.declarativeNetRequest.Rule;
    await start({ origins: [API], rules: [stale] });
    const { getDynamicRules } = extension.chrome.declarativeNetRequest;
    const server = holdResponses();
    const running = execute();
    await server.arrived(`${API}/users`);
    expect(getDynamicRules).toHaveBeenCalled();
    expect(extension.activeDomains()).toEqual(['api.test']);
    server.answer(`${API}/users`);
    await running;
    expect(extension.activeDomains()).toEqual([]);
  });

  it('still sends the request when the rule cannot be added', async () => {
    const { updateDynamicRules } = extension.chrome.declarativeNetRequest;
    updateDynamicRules.mockRejectedValueOnce(new Error('Too many rules'));
    expect(await execute()).toMatchObject({ ok: true });
    expect(await execute()).toMatchObject({ ok: true });
    expect(extension.activeDomains()).toEqual([]);
  });

  it('removes a rule later when Chrome fails to remove it at once', async () => {
    const { updateDynamicRules } = extension.chrome.declarativeNetRequest;
    extension.granted.add('https://other.test/*');
    fetchMock.mockImplementationOnce(async () => {
      updateDynamicRules.mockRejectedValueOnce(new Error('Internal error'));
      return new Response('ok');
    });
    expect(await execute()).toMatchObject({ ok: true });
    expect(extension.activeDomains()).toEqual(['api.test']);
    await execute({ url: 'https://other.test/' });
    expect(extension.activeDomains()).toEqual([]);
  });

  it('works when old rules cannot be read', async () => {
    extension = createFakeChrome({ origins: [API] });
    extension.chrome.declarativeNetRequest.getDynamicRules.mockRejectedValue(
      new Error('Internal error')
    );
    vi.stubGlobal('chrome', extension.chrome);
    vi.resetModules();
    await import('./service-worker');
    expect(await execute()).toMatchObject({ ok: true });
    expect(extension.activeDomains()).toEqual([]);
  });
});

describe('console output', () => {
  it.each([
    ['a successful request', async () => new Response('response-secret')],
    [
      'a failed request',
      async () => {
        throw new TypeError(
          `Request cannot be constructed from a URL that includes credentials: ${API}/url-secret`
        );
      },
    ],
  ])('contains no headers, bodies or paths after %s', async (_name, respond) => {
    fetchMock.mockImplementation(respond);
    await execute({
      method: 'POST',
      url: `${API}/url-secret?token=url-secret`,
      headers: [{ key: 'Authorization', value: 'header-secret', enabled: true }],
      body: { kind: 'text', text: 'body-secret' },
    });
    expect(logs()).not.toMatch(/secret/);
  });

  it('contains no data of a damaged message', async () => {
    const response: ExtensionResponse = await extension.send({
      type: 'EXECUTE_REQUEST',
      version,
      payload: { ...request(), url: `${API}/url-secret`, method: null },
    });
    expect(response.type).toBe('ERROR');
    expect(logs()).not.toMatch(/secret/);
  });
});
