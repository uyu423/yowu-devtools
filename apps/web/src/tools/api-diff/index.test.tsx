import { EditorView } from '@codemirror/view';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { RequestSpec } from '@yowu-devtools/shared';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildToolStateKey, STORAGE_KEYS } from '@/lib/storageKeys';
import { decodeSharePayload } from '@/lib/shareUrl';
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

describe('CORS errors', () => {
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
