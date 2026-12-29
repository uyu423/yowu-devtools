import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExtensionResponse, RequestSpec, ResponseSpec, WebAppMessage } from '@yowu-devtools/shared';
import { buildToolStateKey } from '@/lib/storageKeys';
import { buildShareHash, decodeSharePayload } from '@/lib/shareUrl';
import { readStoredTool } from '@/test/leavePage';
import { pressOnceShown } from '@/test/pressOnceShown';
import { renderApp } from '@/test/renderApp';
import { createKeyValueItem } from '@/lib/http/editableRequest';
import { apiBurstTestTool } from '.';
import type { ApiBurstTestState } from './types';

const KEY = buildToolStateKey('api-burst-test');
const TARGET = 'https://api.test/items';
const Tool = apiBurstTestTool.Component;

const store = (state: Partial<ApiBurstTestState>) => localStorage.setItem(KEY, JSON.stringify({
  state: { url: TARGET, concurrency: 1, loadMode: { type: 'requests', n: 3, durationMs: 1000 }, ...state },
}));
const stored = (): ApiBurstTestState => readStoredTool('api-burst-test').state;
const runButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Run' });
/** The same button stops a running test */
const waitForEnd = () => waitFor(() => expect(runButton()).toBeTruthy());
const openDetails = async () => fireEvent.click(await screen.findByRole('tab', { name: 'Details' }));

/** Accepts the responsible-use dialog that precedes the first run */
function acknowledge() {
  fireEvent.click(screen.getByRole('checkbox', { name: /I have permission/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: /my IP address/ }));
  fireEvent.click(screen.getByRole('button', { name: 'I Understand, Run Test' }));
}
function startRun() {
  fireEvent.click(runButton());
  acknowledge();
}
/** fetch that only settles when aborted */
const hangingFetch = () => vi.fn((_url: string, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
  init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
}));

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  fetchMock = vi.fn(async () => new Response('ok'));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('chrome', undefined);
});

describe('running a test', () => {
  it.each([
    ['button', () => fireEvent.click(runButton())],
    ['shortcut', () => fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true })],
  ])('says at the field that the URL is missing, with the %s', async (_name, start) => {
    const { user } = renderApp(<Tool />);
    const url = screen.getByRole('textbox', { name: 'URL' });
    start();
    expect(screen.getByText('Enter the URL of the request.')).toBeTruthy();
    expect(document.activeElement).toBe(url);
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.type(url, TARGET);
    expect(screen.queryByText('Enter the URL of the request.')).toBeNull();
    expect(stored().url).toBe(TARGET);
    start();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it.each(['api.test/items', '/items', 'ftp://api.test/', 'https:api.test', 'https://'])(
    'does not start with the incomplete URL "%s"',
    (url) => {
      const MESSAGE = 'Enter a complete URL that starts with http:// or https://.';
      store({ url });
      renderApp(<Tool />);
      expect(screen.queryByText(MESSAGE)).toBeNull();
      fireEvent.click(runButton());
      expect(screen.getByText(MESSAGE)).toBeTruthy();
      expect(screen.queryByRole('dialog')).toBeNull();
      const field = screen.getByRole('textbox', { name: 'URL' });
      expect(document.activeElement).toBe(field);
      fireEvent.change(field, { target: { value: ` ${TARGET}` } });
      expect(screen.queryByText(MESSAGE)).toBeNull();
      fireEvent.click(runButton());
      expect(screen.getByRole('dialog')).toBeTruthy();
    }
  );

  // 2 bytes for each character: the limit counts bytes
  const LARGEST = 'é'.repeat(524_288);

  it('does not start with a body above 1 MB', () => {
    const MESSAGE = 'The body is larger than 1 MB. Shorten it to run the test.';
    store({ method: 'POST', body: { mode: 'raw', text: `${LARGEST}a` } });
    renderApp(<Tool />);
    fireEvent.click(runButton());
    // The closed section opens at the field
    expect(screen.getByText(MESSAGE)).toBeTruthy();
    const field = screen.getByRole('textbox', { name: 'Body' });
    expect(document.activeElement).toBe(field);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.change(field, { target: { value: LARGEST } });
    expect(screen.queryByText(MESSAGE)).toBeNull();
    fireEvent.click(runButton());
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('ignores a large body that is not sent', () => {
    store({ method: 'GET', body: { mode: 'raw', text: `${LARGEST}a` } });
    renderApp(<Tool />);
    fireEvent.click(runButton());
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('does not start with more workers than requests', () => {
    const MESSAGE = 'Concurrency cannot exceed total requests';
    vi.stubGlobal('innerWidth', 390);
    store({ concurrency: 4 });
    renderApp(<Tool />);
    expect(screen.queryByText(MESSAGE)).toBeNull();
    fireEvent.click(runButton());
    // The closed settings open at the field
    expect(screen.getByText(MESSAGE)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('spinbutton', { name: 'Concurrency' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.change(screen.getByDisplayValue('3'), { target: { value: '4' } });
    expect(screen.queryByText(MESSAGE)).toBeNull();
    fireEvent.click(runButton());
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('returns the focus to the field from which the test was started', async () => {
    store({});
    const { user } = renderApp(<Tool />);
    const url = screen.getByRole('textbox', { name: 'URL' });
    await user.click(url);
    await user.keyboard('{Control>}{Enter}{/Control}');
    acknowledge();
    await screen.findByText('Status code distribution');
    expect(document.activeElement).toBe(url);
  });

  it('starts only one run when the shortcut repeats', async () => {
    store({});
    renderApp(<Tool />);
    startRun();
    await waitForEnd();
    fetchMock.mockClear();
    act(() => {
      fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
      fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    });
    await waitForEnd();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('accepts the shortcut as soon as the Run button is back', async () => {
    store({});
    renderApp(<Tool />);
    startRun();
    await pressOnceShown(() => screen.queryByRole('button', { name: 'Run' }), {
      key: 'Enter',
      ctrlKey: true,
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(6));
    await waitForEnd();
  });

  it('runs with fractional concurrency from saved settings', async () => {
    store({ concurrency: 2.5 });
    renderApp(<Tool />);
    startRun();
    expect(await screen.findByText('Status code distribution')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('sends nothing when the confirmation is cancelled', async () => {
    store({});
    const { user } = renderApp(<Tool />);
    await user.click(runButton());
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Confirmation Required')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the configured requests and shows the results', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));
    store({ loadMode: { type: 'requests', n: 4, durationMs: 1000 } });
    const { user } = renderApp(<Tool />);
    startRun();
    expect(await screen.findByText('Status code distribution')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(screen.getByText('25.0%')).toBeTruthy();
    expect(screen.getByText('404 Not Found').parentElement!.textContent).toBe('404 Not Found 1 (25.0%)');

    await user.click(screen.getByRole('tab', { name: 'Details' }));
    expect(screen.getByText('3 / 1')).toBeTruthy();
    expect(screen.getByRole('row', { name: 'HTTP 4xx 1 25.00%' })).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: 'Summary' }));
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('asks for confirmation only once per session', async () => {
    store({});
    renderApp(<Tool />);
    fireEvent.keyDown(window, { key: 'Enter', metaKey: true });
    acknowledge();
    await screen.findByText('Status code distribution');
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(6));
    expect(screen.queryByText('Confirmation Required')).toBeNull();
    await waitForEnd();
  });

  it('draws throughput and latency over time', async () => {
    store({ loadMode: { type: 'requests', n: 4, durationMs: 1000 } });
    fetchMock.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(new Response('ok')), 500)));
    vi.useFakeTimers();
    renderApp(<Tool />);
    startRun();
    await act(() => vi.advanceTimersByTimeAsync(1100));
    expect(screen.getByText('2 / 4')).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    fireEvent.click(screen.getByRole('tab', { name: 'Details' }));
    // 4 requests of 500 ms: 2 per second
    expect(screen.getByRole('img', { name: 'RPS Over Time, Max: 2req/s' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Latency Over Time, Max: 500.0ms' })).toBeTruthy();
  });

  it('is ready for another attempt after an internal failure', async () => {
    store({});
    const original = performance.clearResourceTimings;
    performance.clearResourceTimings = () => { throw new Error('engine failed'); };
    try {
      renderApp(<Tool />);
      startRun();
      expect((await screen.findByRole('alert')).textContent).toMatch(/test could not be run/);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      performance.clearResourceTimings = original;
    }
    fireEvent.click(runButton());
    expect(await screen.findByText('Status code distribution')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('stopping a test', () => {
  it('sends nothing more after leaving the page', async () => {
    fetchMock.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(new Response('ok')), 100)));
    store({ loadMode: { type: 'requests', n: 50, durationMs: 1000 } });
    vi.useFakeTimers();
    const { unmount } = renderApp(<Tool />);
    startRun();
    await act(() => vi.advanceTimersByTimeAsync(250));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const { signal } = fetchMock.mock.lastCall![1] as RequestInit;
    unmount();
    expect(signal!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it.each([
    ['the Stop button', () => fireEvent.click(screen.getByRole('button', { name: 'Stop' }))],
    ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' })],
  ])('aborts running requests with %s and shows what was measured', async (_name, stop) => {
    fetchMock = hangingFetch();
    vi.stubGlobal('fetch', fetchMock);
    store({});
    renderApp(<Tool />);
    startRun();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    stop();
    await openDetails();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('row', { name: 'Aborted 1 100.00%' })).toBeTruthy();
  });

  it('closes an open dialog with Escape without stopping the run', async () => {
    vi.stubGlobal('fetch', hangingFetch());
    store({});
    const { user } = renderApp(<Tool />);
    startRun();
    await user.click(screen.getByRole('button', { name: 'Share State' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeTruthy();
    await user.keyboard('{Escape}');
    await waitForEnd();
  });

  it('ends the test with a reset and does not bring its results back', async () => {
    fetchMock = hangingFetch();
    vi.stubGlobal('fetch', fetchMock);
    store({});
    renderApp(<Tool />);
    startRun();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const { signal } = fetchMock.mock.lastCall![1] as RequestInit;
    // Lets the engine finish after the abort
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Reset Tool' })));
    expect(signal!.aborted).toBe(true);
    expect(runButton()).toBeTruthy();
    expect(screen.getByText('Configure a target URL and run the test')).toBeTruthy();
    expect(stored().url).toBe('');
  });

  it('locks the form and asks before leaving the page only during a run', async () => {
    vi.stubGlobal('fetch', hangingFetch());
    store({ method: 'DELETE' });
    renderApp(<Tool />);
    const leave = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(leave()).toBe(false);
    startRun();
    expect(leave()).toBe(true);
    // It stays, so that nothing below it moves
    expect(screen.getByText('CORS Preflight Warning')).toBeTruthy();
    expect(screen.getByDisplayValue(TARGET)).toHaveProperty('disabled', true);
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(leave()).toBe(false));
  });
});

describe('configuration', () => {
  it('saves every setting', async () => {
    store({});
    const { user } = renderApp(<Tool />);
    await user.click(screen.getByRole('button', { name: 'Method GET' }));
    await user.click(screen.getByRole('option', { name: 'POST' }));
    await user.click(screen.getByRole('switch'));
    await user.click(screen.getByRole('button', { name: 'Global' }));
    await user.click(screen.getByRole('button', { name: 'Full' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '3' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Timeout (sec)' }), { target: { value: '5' } });
    await user.click(screen.getByRole('button', { name: 'Duration' }));
    await user.click(screen.getByRole('button', { name: 'Body' }));
    fireEvent.change(screen.getByPlaceholderText('Request body...'), { target: { value: 'hello' } });
    expect(stored()).toMatchObject({
      method: 'POST', useHttp2: true, bodyHandling: 'full', concurrency: 3, timeoutMs: 5000,
      rateLimit: { type: 'global' }, loadMode: { type: 'duration' }, body: { mode: 'raw', text: 'hello' },
    });
  });

  it('counts active parameters and headers on the collapsed sections', async () => {
    store({ params: [createKeyValueItem('a', '1'), createKeyValueItem()], headers: [createKeyValueItem('X-A', '1')] });
    const { user } = renderApp(<Tool />);
    const params = screen.getByRole('button', { name: 'Parameters 1' });
    const headers = screen.getByRole('button', { name: 'Headers 1' });
    await user.click(params);
    fireEvent.change(screen.getAllByLabelText('Parameter')[1], { target: { value: 'b' } });
    expect(params.textContent).toBe('Parameters 2');
    expect(params.getAttribute('aria-expanded')).toBe('true');
    expect(stored().params.map((p) => p.key)).toEqual(['a', 'b']);
    await user.click(params);
    expect(screen.queryByLabelText('Parameter')).toBeNull();
    await user.click(headers);
    await user.click(screen.getByRole('checkbox'));
    expect(headers.textContent!.trim()).toBe('Headers');
    expect(stored().headers[0].enabled).toBe(false);
  });

  it('stops at 20 parameters and 20 headers', async () => {
    store({
      params: Array.from({ length: 20 }, () => createKeyValueItem()),
      headers: Array.from({ length: 19 }, () => createKeyValueItem()),
    });
    const { user } = renderApp(<Tool />);
    await user.click(screen.getByRole('button', { name: 'Parameters' }));
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Add Parameter' }).disabled).toBe(true);
    expect(screen.getByText('Maximum parameters reached (20)')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Headers' }));
    const add = screen.getByRole<HTMLButtonElement>('button', { name: 'Add Header' });
    expect(add.disabled).toBe(false);
    await user.click(add);
    expect(add.disabled).toBe(true);
    expect(screen.getByText('Maximum headers reached (20)')).toBeTruthy();
    expect(stored().headers).toHaveLength(20);
  });

  it('collapses the load settings on small screens', async () => {
    vi.stubGlobal('innerWidth', 390);
    const { user } = renderApp(<Tool />);
    expect(screen.queryByRole('slider')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Load Configuration' }));
    expect(screen.getByRole('slider')).toBeTruthy();
  });

  it('starts from a request sent by another tool', () => {
    renderApp(<Tool />, { pathname: '/api-burst-test/', state: { tool: 'api-burst-test', url: TARGET, method: 'PUT' } });
    expect(screen.getByDisplayValue(TARGET)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Method PUT' })).toBeTruthy();
  });

  it('copies the command for hey, once there is a URL', async () => {
    const { user } = renderApp(<Tool />);
    const copy = screen.getByRole<HTMLButtonElement>('button', { name: 'Copy hey CLI Command' });
    expect(copy.disabled).toBe(true);
    await user.type(screen.getByRole('textbox', { name: 'URL' }), TARGET);
    await user.click(copy);
    expect(await navigator.clipboard.readText()).toBe(`hey -n 100 -c 5 -t 10 "${TARGET}"`);
  });

  it('resets settings and results', async () => {
    store({});
    const { user } = renderApp(<Tool />);
    startRun();
    await screen.findByText('Status code distribution');
    await user.click(screen.getByRole('button', { name: 'Reset Tool' }));
    expect(stored()).toMatchObject({ url: '', concurrency: 5 });
    expect(screen.queryByText('Status code distribution')).toBeNull();
    expect(screen.getByText('Configure a target URL and run the test')).toBeTruthy();
  });
});

describe('share link', () => {
  it('edits one item at a time after opening a link', async () => {
    const pair = (key: string) => ({ key, value: '1', enabled: true });
    const hash = buildShareHash({
      v: 1, tool: 'api-burst-test',
      state: { url: TARGET, params: [pair('a'), pair('b')], headers: [pair('X-A'), pair('X-B')] },
    });
    const { user } = renderApp(<Tool />, `/api-burst-test/${hash}`);
    await user.click(screen.getByRole('button', { name: 'Parameters 2' }));
    await user.click(screen.getByRole('button', { name: 'Headers 2' }));
    fireEvent.change(screen.getByDisplayValue('b'), { target: { value: 'c' } });
    fireEvent.change(screen.getByDisplayValue('X-A'), { target: { value: 'X-C' } });
    expect(stored().params.map((p) => p.key)).toEqual(['a', 'c']);
    expect(stored().headers.map((h) => h.key)).toEqual(['X-C', 'X-B']);
    await user.click(screen.getByRole('button', { name: 'Add Parameter' }));
    expect(new Set(stored().params.map((p) => p.id)).size).toBe(3);
  });

  it('keeps HTTP/2 mode and body handling', async () => {
    expect(await share({ useHttp2: true, concurrency: 30, bodyHandling: 'full' }))
      .toMatchObject({ useHttp2: true, concurrency: 30, bodyHandling: 'full' });
  });

  const share = async (state: Partial<ApiBurstTestState>, copy = 'Copy Link') => {
    store(state);
    const { user } = renderApp(<Tool />, '/api-burst-test/');
    await user.click(screen.getByRole('button', { name: 'Share State' }));
    await user.click(screen.getByRole('button', { name: copy }));
    const link = new URL(await navigator.clipboard.readText());
    return decodeSharePayload<Partial<ApiBurstTestState>>(new URLSearchParams(link.hash.slice(1)).get('d')!, 'api-burst-test')!;
  };
  const headers = [createKeyValueItem('Authorization', 'secret'), createKeyValueItem('X-Off', '1', false)];

  it('leaves out headers and empty fields', async () => {
    const shared = await share({ headers });
    expect(shared).toMatchObject({ url: TARGET, method: 'GET', concurrency: 1 });
    expect(JSON.stringify(shared)).not.toContain('secret');
    expect(shared).not.toHaveProperty('body');
    expect(shared).not.toHaveProperty('params');
  });

  it('includes active parameters and the body', async () => {
    const shared = await share({
      params: [createKeyValueItem('q', '1'), createKeyValueItem('', 'nameless')],
      body: { mode: 'json', text: '{}' },
    });
    expect(shared.params).toMatchObject([{ key: 'q', value: '1', enabled: true }]);
    expect(shared.body).toEqual({ mode: 'json', text: '{}' });
  });

  it('opens a link of an old version and forgets its credentials', async () => {
    const hash = buildShareHash({
      v: 1, tool: 'api-burst-test',
      state: {
        url: TARGET, concurrency: 1, loadMode: { type: 'requests', n: 1, durationMs: 1000 },
        auth: { username: 'u', password: 'old secret' },
        sharePrivacy: { includeHeaders: true, includeAuth: true },
        acknowledged: true,
      },
    });
    const { user } = renderApp(<Tool />, `/api-burst-test/${hash}`);
    await user.type(screen.getByDisplayValue(TARGET), '/1');
    expect(stored().url).toBe(`${TARGET}/1`);
    for (const field of ['auth', 'sharePrivacy', 'acknowledged']) expect(stored()).not.toHaveProperty(field);
    // The link cannot answer the question whether the server may be tested
    startRun();
    expect(await screen.findByText('Status code distribution')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(`${TARGET}/1`, expect.objectContaining({ headers: {} }));
  });
});

describe('with the Chrome extension', () => {
  const ok: ResponseSpec = {
    id: '1', ok: true, status: 200, statusText: 'OK', headers: { 'x-a': '1' },
    body: { kind: 'text', data: 'hello' }, timingMs: 1,
  } as unknown as ResponseSpec;
  const response = (payload: Partial<ResponseSpec>) =>
    ({ type: 'RESPONSE', payload: { ...ok, ...payload } }) as unknown as ExtensionResponse;

  const connect = async (state: Partial<ApiBurstTestState>, reply: ExtensionResponse) => {
    const sent: RequestSpec[] = [];
    vi.stubGlobal('chrome', {
      runtime: {
        sendMessage: (_id: string, message: WebAppMessage, callback: (value: unknown) => void) => {
          if (message.type === 'EXECUTE_REQUEST') sent.push(message.payload);
          callback(message.type === 'PING' ? { type: 'PONG' } : reply);
        },
      },
    });
    store({ bodyHandling: 'full', loadMode: { type: 'requests', n: 2, durationMs: 1000 }, ...state });
    const { user } = renderApp(<Tool />);
    const cookies = await screen.findByRole('checkbox', { name: 'Cookies' });
    return { sent, user, cookies };
  };
  const finish = async () => {
    startRun();
    await openDetails();
  };

  it('sends requests through the extension, with cookies when asked', async () => {
    const { sent, user, cookies } = await connect({
      method: 'POST', body: { mode: 'json', text: '{"a":1}' }, timeoutMs: 4000,
    }, response({}));
    await user.click(cookies);
    await finish();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sent).toHaveLength(2);
    expect(sent[0]).toMatchObject({
      method: 'POST',
      url: TARGET,
      headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
      body: { kind: 'json', text: '{"a":1}' },
      options: { timeoutMs: 4000, credentials: 'include', includeCookies: true },
    });
    expect(sent[0].id).not.toBe(sent[1].id);
    expect(screen.getByText('2 / 0')).toBeTruthy();
    expect(screen.getByText('10 B')).toBeTruthy(); // twice "hello"
  });

  it('sends other bodies as text and decodes base64 responses', async () => {
    const { sent } = await connect(
      { method: 'PUT', body: { mode: 'raw', text: 'plain' } },
      response({ body: { kind: 'base64', data: btoa('abc') } })
    );
    await finish();
    expect(sent[0]).toMatchObject({ body: { kind: 'text', text: 'plain' }, options: { credentials: 'omit', includeCookies: false } });
    expect(screen.getByText('6 B')).toBeTruthy(); // twice "abc"
  });

  it('accepts responses without a body or headers', async () => {
    const { sent } = await connect({}, response({ body: undefined, headers: undefined }));
    await finish();
    expect(sent[0].body).toEqual({ kind: 'none' });
    expect(screen.getByText('2 / 0')).toBeTruthy();
    expect(screen.getByText('0 B')).toBeTruthy();
  });

  it.each([204, 205, 304])('counts status %i as a response', async (status) => {
    await connect({}, response({ status, body: { kind: 'text', data: '' } }));
    await finish();
    expect(screen.getByText('2 / 0')).toBeTruthy();
    expect(screen.getByText(/No errors occurred/)).toBeTruthy();
  });

  it.each(['stream', 'full'] as const)('counts the bytes of binary responses in %s mode', async (bodyHandling) => {
    await connect({ bodyHandling }, response({ body: { kind: 'base64', data: btoa('\x00\xff\x10\x80') } }));
    await finish();
    expect(screen.getByText('8 B')).toBeTruthy(); // twice 4 bytes
  });

  it.each([
    ['TIMEOUT', 'Request timeout after 100ms', 'Timeout 2 100.00%'],
    ['PERMISSION_DENIED', 'Permission not granted', 'Network Error 2 100.00%'],
  ])('counts a %s reply as an error, not as status 200', async (code, message, row) => {
    await connect({}, response({ ok: false, status: undefined, body: undefined, error: { code, message } }));
    await finish();
    expect(screen.getByText('0 / 2')).toBeTruthy();
    expect(screen.getByRole('row', { name: row })).toBeTruthy();
  });

  it.each([
    ['the user stops the test', 'Aborted', {}, () => fireEvent.click(screen.getByRole('button', { name: 'Stop' }))],
    ['the user leaves the page', 'Aborted', {}, () => fireEvent(window, new Event('pagehide'))],
    ['they take too long', 'Timeout', { timeoutMs: 100, loadMode: { type: 'requests', n: 2, durationMs: 1000 } }, () => {}],
  ] as const)('stops the running requests when %s', async (_name, error, settings, stop) => {
    const messages: WebAppMessage[] = [];
    vi.stubGlobal('chrome', {
      runtime: {
        // Answers nothing but the connection check
        sendMessage: (_id: string, message: WebAppMessage, callback: (value: unknown) => void) => {
          if (message.type === 'PING') callback({ type: 'PONG' });
          else messages.push(message);
        },
      },
    });
    store({ concurrency: 2, loadMode: { type: 'requests', n: 10, durationMs: 1000 }, ...settings });
    renderApp(<Tool />);
    await screen.findByRole('checkbox', { name: 'Cookies' });
    startRun();
    await waitFor(() => expect(messages.length).toBeGreaterThanOrEqual(2));
    stop();
    await openDetails();
    const ids = (type: string) => messages.flatMap((message) =>
      message.type === type && 'payload' in message && 'id' in message.payload ? [message.payload.id] : []);
    expect(ids('EXECUTE_REQUEST')).toHaveLength(2);
    expect(ids('CANCEL_REQUEST')).toEqual(ids('EXECUTE_REQUEST'));
    expect(screen.getByRole('row', { name: `${error} 2 100.00%` })).toBeTruthy();
  });

  it('counts extension errors as failed requests', async () => {
    await connect({}, { type: 'ERROR', error: { code: 'NETWORK_ERROR', message: 'unreachable host' } } as ExtensionResponse);
    await finish();
    expect(screen.getByRole('row', { name: 'Network Error 2 100.00%' })).toBeTruthy();
  });
});

it('shows the Mac shortcut on Apple devices', async () => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
  const { user } = renderApp(<Tool />);
  expect(screen.getByText(/⌘↵ to run test/)).toBeTruthy();
  await user.hover(runButton());
  expect(screen.getByText('⌘↵')).toBeTruthy();
});
