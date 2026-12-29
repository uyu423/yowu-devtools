import { EditorView } from '@codemirror/view';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { RequestSpec } from '@yowu-devtools/shared';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildToolStateKey, STORAGE_KEYS } from '@/lib/storageKeys';
import { decodeSharePayload } from '@/lib/shareUrl';
import { pressOnceShown } from '@/test/pressOnceShown';
import { renderApp } from '@/test/renderApp';
import type { ApiDiffState } from './types';
import { apiDiffTool } from '.';

const WAIT = { timeout: 5000 };
const request: Partial<ApiDiffState> = {
  path: '/users',
  domainA: 'https://a.dev',
  domainB: 'https://b.dev',
};
const saved = (): ApiDiffState =>
  JSON.parse(localStorage.getItem(buildToolStateKey('api-diff'))!).state;

function setup(state: Partial<ApiDiffState> = request) {
  return renderApp(<apiDiffTool.Component />, {
    pathname: '/api-diff/',
    state: { tool: 'api-diff', ...state },
  });
}

/** fetch mock that answers by domain with a JSON body, or throws an Error. */
function mockFetch(a: unknown, b: unknown) {
  const mock = vi.fn(async (url: string) => {
    const answer = url.startsWith('https://a.dev') ? a : b;
    if (answer instanceof Error) throw answer;
    return new Response(JSON.stringify(answer));
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

/** fetch mock that stays pending until its request is aborted. */
function mockPendingFetch() {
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
  return signals;
}
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));

/** Installs an extension that answers every request with the given JSON. */
function installExtension(answer: unknown) {
  const specs: RequestSpec[] = [];
  vi.stubGlobal('chrome', {
    runtime: {
      sendMessage: (
        _id: string,
        message: { type: string; payload: RequestSpec },
        reply: (response: unknown) => void
      ) => {
        if (message.type === 'PING') return reply({ type: 'PONG' });
        if (message.type === 'CHECK_PERMISSION')
          return reply({ type: 'PERMISSION_STATUS', payload: { granted: true } });
        specs.push(message.payload);
        reply({
          type: 'RESPONSE',
          payload: { ok: true, status: 200, body: { kind: 'text', data: JSON.stringify(answer) } },
        });
      },
    },
  });
  return specs;
}
const execute = () => screen.getByRole('button', { name: 'Execute' });

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});

describe('comparing', () => {
  it('reports the differing fields of the two responses', async () => {
    const fetchMock = mockFetch({ id: 1, name: 'Kim' }, { name: 'Lee', id: 1 });
    const { user } = setup();
    await user.click(execute());
    expect(await screen.findByText('Responses are different', {}, WAIT)).toBeTruthy();
    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows).toHaveLength(2);
    expect(within(rows[1]).getAllByRole('cell').map((c) => c.textContent)).toEqual([
      'name',
      '"Kim"',
      '"Lee"',
    ]);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://a.dev/users',
      'https://b.dev/users',
    ]);
  });

  it('reports reordered JSON as identical and adds the request to the history', async () => {
    mockFetch({ a: 1, b: 2 }, { b: 2, a: 1 });
    const { user } = setup();
    await user.click(execute());
    expect(await screen.findByText('Responses are identical', {}, WAIT)).toBeTruthy();
    expect(screen.getByTitle('Show history').textContent).toBe('History1');
  });

  it('moves a query typed in the path into the parameters of the request', async () => {
    const fetchMock = mockFetch({}, {});
    const { user } = setup({ ...request, path: '/users?page=2' });
    await user.click(execute());
    await screen.findByText('Responses are identical', {}, WAIT);
    expect(fetchMock.mock.calls[0][0]).toBe('https://a.dev/users?page=2');
    expect(saved().path).toBe('/users');
    expect(saved().params).toContainEqual(expect.objectContaining({ key: 'page', value: '2' }));
  });

  it('extracts the query itself when run by keyboard from the path field', async () => {
    const fetchMock = mockFetch({}, {});
    setup({ ...request, path: '/users?page=2' });
    await screen.findByRole('button', { name: 'Not Connected' }, WAIT);
    fireEvent.keyDown(window, { key: 'Enter', metaKey: true });
    await screen.findByText('Responses are identical', {}, WAIT);
    expect(fetchMock.mock.calls[0][0]).toBe('https://a.dev/users?page=2');
    expect(saved().path).toBe('/users');
  });

  it.each(['ctrlKey', 'metaKey'])('sends one request per domain on %s + Enter', async (modifier) => {
    const fetchMock = mockFetch({}, {});
    setup();
    fireEvent.keyDown(window, { key: 'Enter', [modifier]: true });
    await screen.findByText('Responses are identical', {}, WAIT);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('accepts the shortcut as soon as the Execute button is back', async () => {
    const fetchMock = mockFetch({}, {});
    setup();
    fireEvent.click(execute());
    await pressOnceShown(() => screen.queryByRole('button', { name: 'Execute' }), {
      key: 'Enter',
      ctrlKey: true,
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));
    expect(await screen.findByText('Responses are identical', {}, WAIT)).toBeTruthy();
  });

  it('ignores Ctrl+Enter while requests are running', async () => {
    const signals = mockPendingFetch();
    setup();
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(signals.map((s) => s.aborted)).toEqual([false, false]);
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('shows large integers exactly in the table, the tree and Text Diff', async () => {
    vi.stubGlobal('fetch', async (url: string) =>
      new Response(`{"id":${url.startsWith('https://a.dev') ? '9007199254740993' : '9007199254740992'}}`)
    );
    const { user, location } = setup();
    await user.click(execute());
    await screen.findByText('Responses are different', {}, WAIT);
    const [, row] = within(screen.getByRole('table')).getAllByRole('row');
    expect(within(row).getAllByRole('cell').map((c) => c.textContent)).toEqual([
      'id',
      '9007199254740993',
      '9007199254740992',
    ]);
    expect(screen.getAllByText('9007199254740993')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Compare in Text Diff' }));
    expect(location().state).toEqual({
      left: '{\n  "id": 9007199254740993\n}',
      right: '{\n  "id": 9007199254740992\n}',
    });
  });

  it.each([
    ['path', { ...request, path: ' ' }, 'Please enter a path'],
    ['second domain', { ...request, domainB: '' }, 'Please enter both domains'],
  ])('asks for a missing %s instead of sending', async (_name, state, message) => {
    const fetchMock = mockFetch({}, {});
    const { user } = setup(state);
    await user.click(execute());
    expect(toast.error).toHaveBeenCalledWith(message);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('aborts the running requests from the Cancel button', async () => {
    const signals: AbortSignal[] = [];
    vi.stubGlobal(
      'fetch',
      (_url: string, { signal }: { signal: AbortSignal }) =>
        new Promise(() => void signals.push(signal))
    );
    const { user } = setup();
    await user.click(execute());
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(signals.map((s) => s.aborted)).toEqual([true, true]);
    expect(execute()).toBeTruthy();
  });

  it('returns to an idle state on Escape', async () => {
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    const { user } = setup();
    await user.click(execute());
    expect(screen.queryByRole('button', { name: 'Execute' })).toBeNull();
    await user.keyboard('{Escape}');
    expect(execute()).toBeTruthy();
  });
});

describe('cancelling', () => {
  const expectNothingRecorded = () => {
    expect(screen.getAllByText('No response yet')).toHaveLength(2);
    expect(screen.getByTitle('Show history').textContent).toBe('History');
    expect(saved()).toMatchObject({ responseA: null, responseB: null });
    expect(execute()).toBeTruthy();
  };

  it.each([
    ['the Cancel button', () => fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))],
    ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' })],
  ])('aborts with %s and records neither an error nor history', async (_name, cancel) => {
    const signals = mockPendingFetch();
    const { user } = setup();
    await user.click(execute());
    cancel();
    await settle();
    expect(signals.map((s) => s.aborted)).toEqual([true, true]);
    expectNothingRecorded();
  });

  it('ignores answers of the extension that arrive after cancelling', async () => {
    const answers: (() => void)[] = [];
    vi.stubGlobal('chrome', {
      runtime: {
        sendMessage: (_id: string, { type }: { type: string }, reply: (r: unknown) => void) => {
          if (type === 'PING') return reply({ type: 'PONG' });
          if (type === 'CHECK_PERMISSION')
            return reply({ type: 'PERMISSION_STATUS', payload: { granted: true } });
          if (type === 'EXECUTE_REQUEST')
            answers.push(() => reply({ type: 'RESPONSE', payload: { ok: true, status: 200 } }));
        },
      },
    });
    const { user } = setup();
    await screen.findByRole('checkbox', { name: 'Include Cookies' }, WAIT);
    await user.click(execute());
    await waitFor(() => expect(answers).toHaveLength(2));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    // A second run must not be ended by the answers to the first one
    await user.click(execute());
    await waitFor(() => expect(answers).toHaveLength(4));
    answers.slice(0, 2).forEach((answer) => answer());
    await settle();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    answers.slice(2).forEach((answer) => answer());
    await settle();
    expectNothingRecorded();
  });

  it.each([
    ['resetting the tool', async (user: ReturnType<typeof setup>['user']) => {
      await user.click(screen.getByTitle('Reset Tool'));
    }],
    ['loading a request from the history', async (user: ReturnType<typeof setup>['user']) => {
      await user.click(screen.getByTitle('Show history'));
      await user.click(screen.getByText('/users'));
    }],
  ])('stops the running requests when %s', async (_name, replace) => {
    mockFetch({}, {});
    const { user } = setup();
    await user.click(execute());
    await screen.findByText('Responses are identical', {}, WAIT);
    const signals = mockPendingFetch();
    await user.click(execute());
    await replace(user);
    await settle();
    expect(signals.map((s) => s.aborted)).toEqual([true, true]);
    expect(saved()).toMatchObject({ responseA: null, responseB: null });
    expect(execute()).toBeTruthy();
  });

  it('is ready to run after a reload during a request', async () => {
    localStorage.setItem(
      buildToolStateKey('api-diff'),
      JSON.stringify({ state: { ...request, isExecuting: true }, updatedAt: 1 })
    );
    const fetchMock = mockFetch({}, {});
    const { user } = renderApp(<apiDiffTool.Component />, '/api-diff/');
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
    await user.click(execute());
    await screen.findByText('Responses are identical', {}, WAIT);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('CORS errors', () => {
  it('stays closed while the request is edited, and opens again for a new failure', async () => {
    mockFetch(new TypeError('Failed to fetch'), {});
    const { user } = setup();
    await user.click(execute());
    await screen.findByText('CORS Error Detected', {}, WAIT);
    await user.click(screen.getAllByRole('button', { name: 'Cancel' }).at(-1)!);
    await user.type(screen.getByPlaceholderText('https://api-a.example.com'), '/v2');
    await settle();
    expect(screen.queryByText('CORS Error Detected')).toBeNull();
    await user.click(execute());
    expect(await screen.findByText('CORS Error Detected', {}, WAIT)).toBeTruthy();
  });

  it.each([
    ['A', new TypeError('Failed to fetch'), {}],
    ['B', {}, new TypeError('Failed to fetch')],
  ])('explains a blocked request to domain %s', async (_side, a, b) => {
    mockFetch(a, b);
    const { user } = setup();
    await user.click(execute());
    expect(await screen.findByText('CORS Error Detected', {}, WAIT)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Install Chrome Extension' })).toBeTruthy();
    await user.click(screen.getAllByRole('button', { name: 'Cancel' }).at(-1)!);
    expect(screen.queryByText('CORS Error Detected')).toBeNull();
  });

  it('closes with Escape and returns the focus to the Execute button', async () => {
    mockFetch(new TypeError('Failed to fetch'), {});
    const { user } = setup();
    await user.click(execute());
    await screen.findByRole('dialog', { name: 'CORS Error Detected' }, WAIT);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(execute());
  });

  it('retries through the extension and remembers both origins', async () => {
    const fetchMock = mockFetch(new TypeError('Failed to fetch'), {});
    const { user } = setup();
    await screen.findByRole('button', { name: 'Not Connected' }, WAIT);
    await user.click(execute());
    await screen.findByText('CORS Error Detected', {}, WAIT);

    // The user installs the extension and lets the page look for it again
    const specs = installExtension({ via: 'extension' });
    await user.click(screen.getByRole('button', { name: 'Not Connected' }));
    await user.click(
      await screen.findByRole('button', { name: 'Retry with Extension' }, WAIT)
    );
    expect(await screen.findByText('Responses are identical', {}, WAIT)).toBeTruthy();
    expect(screen.getAllByText('via Extension')).toHaveLength(2);
    expect(specs.map((s) => s.url)).toEqual(['https://a.dev/users', 'https://b.dev/users']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.apiTester.corsAllowlist)!)).toEqual([
      'https://a.dev',
      'https://b.dev',
    ]);
  });
});

describe('extension', () => {
  it('sends cookies only when the box is ticked', async () => {
    const specs = installExtension({});
    const { user } = setup();
    await user.click(await screen.findByRole('checkbox', { name: 'Include Cookies' }, WAIT));
    await user.click(execute());
    await screen.findByText('Responses are identical', {}, WAIT);
    expect(specs.map((s) => s.options.includeCookies)).toEqual([true, true]);
  });
});

describe('form, history and sharing', () => {
  it('saves edits and resets them', async () => {
    const { user, container } = setup({ ...request, method: 'POST', body: '{"a":1}' });
    await user.type(screen.getByPlaceholderText('https://api-a.example.com'), '/v2');
    await user.type(screen.getByPlaceholderText('https://api-b.example.com'), '/v3');
    await user.type(screen.getAllByPlaceholderText('param')[0], 'q');
    await user.type(screen.getAllByPlaceholderText('header')[0], 'X-Id');
    await user.type(screen.getByPlaceholderText('/api/v1/example'), '/7');
    await user.selectOptions(screen.getByRole('combobox'), 'PUT');
    const editor = EditorView.findFromDOM(container.querySelector<HTMLElement>('.cm-editor')!)!;
    act(() =>
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: '[2]' } })
    );
    expect(saved()).toMatchObject({
      domainA: 'https://a.dev/v2',
      domainB: 'https://b.dev/v3',
      method: 'PUT',
      path: '/users/7',
      body: '[2]',
      params: [{ key: 'q' }],
      headers: [{ key: 'X-Id' }],
    });
    await user.click(screen.getByTitle('Reset Tool'));
    expect(saved()).toMatchObject({
      domainA: '',
      domainB: '',
      method: 'GET',
      body: '',
      params: [{ key: '', value: '' }],
      headers: [{ key: '', value: '' }],
    });
  });

  it('switches the tabs of each side separately', async () => {
    mockFetch({ side: 'a' }, { side: 'b' });
    const { user } = setup();
    await user.click(execute());
    await screen.findByText('Responses are different', {}, WAIT);
    await user.click(screen.getAllByRole('button', { name: 'Curl' })[0]);
    expect(screen.getByText(/^curl/).textContent).toContain("'https://a.dev/users'");
    await user.click(screen.getAllByRole('button', { name: 'Curl' })[1]);
    expect(screen.getAllByText(/^curl/).map((e) => e.textContent)).toEqual([
      expect.stringContaining("'https://a.dev/users'"),
      expect.stringContaining("'https://b.dev/users'"),
    ]);
  });

  it('restores a request from the history', async () => {
    mockFetch({}, {});
    const { user } = setup({
      ...request,
      method: 'DELETE',
      params: [{ id: 'p', key: 'id', value: '1' }],
      headers: [{ id: 'h', key: 'X-Id', value: '7' }],
    });
    await user.click(execute());
    await screen.findByText('Responses are identical', {}, WAIT);
    await user.click(screen.getByTitle('Reset Tool'));
    expect(saved().path).not.toBe('/users');

    await user.click(screen.getByTitle('Show history'));
    await user.click(screen.getByText('/users?id=1'));
    expect(saved()).toMatchObject({
      ...request,
      method: 'DELETE',
      params: [{ key: 'id', value: '1' }],
      headers: [{ key: 'X-Id', value: '7' }],
      responseA: null,
      responseB: null,
    });
    expect(toast.success).toHaveBeenCalledWith('Configuration loaded from history');
  });

  it('gives a restored request without parameters an empty row to type in', async () => {
    mockFetch({}, {});
    const { user } = setup();
    await user.click(execute());
    await screen.findByText('Responses are identical', {}, WAIT);
    await user.click(screen.getByTitle('Show history'));
    await user.click(screen.getByText('/users'));
    expect(saved().params).toMatchObject([{ key: '', value: '' }]);
    expect(saved().headers).toMatchObject([{ key: '', value: '' }]);
  });

  it('shares the request without responses or blank rows', async () => {
    mockFetch({ secret: 1 }, { secret: 2 });
    const { user } = setup();
    await user.click(execute());
    await screen.findByText('Responses are different', {}, WAIT);
    await user.click(screen.getByTitle('Share State'));
    await user.click(screen.getByRole('button', { name: 'Copy Link' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Share link copied.'));
    const url = new URL(await navigator.clipboard.readText());
    const payload = new URLSearchParams(url.hash.slice(1)).get('d')!;
    expect(decodeSharePayload(payload, 'api-diff')).toEqual({
      ...request,
      method: 'GET',
      params: [],
      headers: [],
      body: '',
      includeCookies: false,
    });
  });

  it('uses the extension for remembered origins on the next visit', async () => {
    localStorage.setItem(
      STORAGE_KEYS.apiTester.corsAllowlist,
      JSON.stringify(['https://b.dev'])
    );
    const fetchMock = mockFetch({}, {});
    installExtension({});
    setup();
    await screen.findByRole('checkbox', { name: 'Include Cookies' }, WAIT);
    await act(async () => void fireEvent.click(execute()));
    await screen.findByText('Responses are identical', {}, WAIT);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
