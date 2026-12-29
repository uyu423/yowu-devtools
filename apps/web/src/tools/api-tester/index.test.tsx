import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { toast, Toaster } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildShareHash, decodeSharePayload } from '@/lib/shareUrl';
import { buildToolStateKey, SESSION_KEYS, STORAGE_KEYS } from '@/lib/storageKeys';
import { pressOnceShown } from '@/test/pressOnceShown';
import { renderApp } from '@/test/renderApp';
import { apiBurstTestTool } from '../api-burst-test';
import { curlParserTool } from '../curl-parser';
import type { ApiTesterState, HistoryItem } from './types';
import { apiTesterTool } from '.';

// jsdom has no text layout, which CodeMirror asks for
Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList;
// Pressing a button inside a toast starts a swipe gesture
Element.prototype.setPointerCapture ??= () => {};

const PATH = '/api-tester/';
const fetchMock = vi.fn<typeof fetch>();

/** Opens the tool with the given state saved, as after a page reload. */
function setup(state: Partial<ApiTesterState> = {}, entry = PATH) {
  if (Object.keys(state).length > 0) {
    localStorage.setItem(
      buildToolStateKey('api-tester'),
      JSON.stringify({ state, updatedAt: 0 })
    );
  }
  return renderApp(
    <>
      <apiTesterTool.Component />
      <Toaster />
    </>,
    entry
  );
}

const kv = (key: string, value: string, enabled = true) => ({
  id: `${key}-${value}`,
  key,
  value,
  enabled,
});
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const menuItem = (name: string) => screen.getByRole('menuitem', { name });
/** What an open section shows below its button */
const contentOf = (toggle: HTMLElement) =>
  document.getElementById(toggle.getAttribute('aria-controls')!)!;
const urlInput = () =>
  screen.getByPlaceholderText<HTMLInputElement>('Enter URL or paste cURL command');
/** Values of all text inputs with the given placeholder */
const values = (placeholder: string) =>
  screen
    .queryAllByPlaceholderText<HTMLInputElement>(placeholder)
    .map((input) => input.value);
/** Button of a section that shows how many of its rows are in use */
const section = (name: string, count: number) =>
  button(new RegExp(`^${name} ?${count}$`));
const method = () => button(/^Method /).textContent;
/** Chooses an option of the shared Select with this label */
async function choose(
  user: ReturnType<typeof renderApp>['user'],
  label: string,
  option: string
) {
  await user.click(button(new RegExp(`^${label} `)));
  await user.click(screen.getByRole('option', { name: option }));
}
const storedHistory = () =>
  JSON.parse(localStorage.getItem(STORAGE_KEYS.apiTester.history)!) as HistoryItem[];

type Message = { type: string; payload?: unknown };

function installExtension() {
  const sent: Message[] = [];
  const replies: Record<string, unknown> = {
    PING: { type: 'PONG' },
    CHECK_PERMISSION: { type: 'PERMISSION_STATUS', payload: { granted: true } },
    EXECUTE_REQUEST: {
      type: 'RESPONSE',
      payload: {
        id: 'r',
        ok: true,
        status: 200,
        body: { kind: 'text', data: 'from extension' },
      },
    },
  };
  vi.stubGlobal('chrome', {
    runtime: {
      sendMessage: (_id: string, message: Message, reply: (r: unknown) => void) => {
        sent.push(message);
        reply(replies[message.type]);
      },
    },
  });
  return () => sent.filter((message) => message.type === 'EXECUTE_REQUEST');
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  fetchMock.mockReset();
  fetchMock.mockImplementation(
    async () => new Response('pong', { headers: { 'Content-Type': 'text/plain' } })
  );
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  toast.dismiss();
});

describe('sending a request', () => {
  it('needs a URL and says so', async () => {
    const { user } = setup();
    for (const name of ['Burst Test', 'Send to API Diff']) {
      expect(button(name)).toHaveProperty('disabled', true);
    }
    expect(screen.queryByText('Enter the URL of the request.')).toBeNull();
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(screen.getByText('Enter the URL of the request.')).toBeTruthy();
    await user.click(button('Send'));
    expect(document.activeElement).toBe(urlInput());
    expect(urlInput().getAttribute('aria-invalid')).toBe('true');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStorage.getItem(STORAGE_KEYS.apiTester.history)).toBeNull();

    await user.type(urlInput(), 'h');
    expect(screen.queryByText('Enter the URL of the request.')).toBeNull();
    expect(urlInput().getAttribute('aria-invalid')).toBeNull();
  });

  it('sends the pasted URL and shows and records the response', async () => {
    const { user } = setup();
    await user.click(urlInput());
    await user.paste('https://api.test/ping?a=1&b=two%20words');
    expect(values('Parameter')).toEqual(['a', 'b', '']);
    expect(values('Value')).toEqual(['1', 'two words', '']);
    expect(section('Query Parameters', 2)).toBeTruthy();

    await user.click(button('Send'));
    expect(await screen.findByText('pong')).toBeTruthy();
    expect(screen.getByText('200 OK')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.test/ping?a=1&b=two+words'
    );
    expect(urlInput().value).toBe('https://api.test/ping');
    expect(storedHistory()).toHaveLength(1);
    expect(storedHistory()[0]).toMatchObject({
      request: { method: 'GET' },
      response: { status: 200 },
    });
  });

  it('reads query parameters while the URL is typed', () => {
    setup();
    fireEvent.change(urlInput(), { target: { value: 'https://api.test/?x=1' } });
    expect(values('Parameter')).toEqual(['x', '']);
    fireEvent.change(urlInput(), { target: { value: 'https://api.test/new' } });
    expect(urlInput().value).toBe('https://api.test/new');
  });

  it.each([{ ctrlKey: true }, { metaKey: true }])(
    'sends with the keyboard shortcut %o',
    async (modifier) => {
      setup({ url: 'https://api.test/ping' });
      fireEvent.keyDown(window, { key: 'Enter' });
      fireEvent.keyDown(window, { key: 'a', ...modifier });
      expect(fetchMock).not.toHaveBeenCalled();
      fireEvent.keyDown(window, { key: 'Enter', ...modifier });
      expect(await screen.findByText('pong')).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledOnce();
    }
  );

  it('accepts the shortcut as soon as the Send button is back', async () => {
    setup({ url: 'https://api.test/ping' });
    fireEvent.click(button('Send'));
    await pressOnceShown(() => screen.queryByRole('button', { name: 'Send' }), {
      key: 'Enter',
      ctrlKey: true,
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('pong')).toBeTruthy();
  });

  it('locks the form while loading and can be cancelled', async () => {
    fetchMock.mockImplementation(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options!.signal!.addEventListener('abort', () =>
            reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
          );
        })
    );
    const { user } = setup({ url: 'https://api.test/slow' });
    await user.click(button('Send'));
    expect(screen.getByText('Sending request...')).toBeTruthy();
    expect(urlInput().disabled).toBe(true);
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(fetchMock).toHaveBeenCalledOnce();

    await user.click(button('Stop'));
    expect(await screen.findByRole('button', { name: 'Send' })).toBeTruthy();
    expect(fetchMock.mock.calls[0][1]!.signal!.aborted).toBe(true);
    expect(urlInput().disabled).toBe(false);
    expect(await screen.findByText('Request cancelled')).toBeTruthy();

    // The tooltip of the button names Esc as shortcut
    fireEvent.keyDown(window, { key: 'Escape' });
    await user.click(button('Send'));
    const { signal } = fetchMock.mock.calls[1][1]!;
    expect(signal!.aborted).toBe(false);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(signal!.aborted).toBe(true);
    expect(await screen.findByRole('button', { name: 'Send' })).toBeTruthy();
  });
});

describe('editing a request', () => {
  it('edits query parameters and headers', async () => {
    const { user } = setup({
      url: 'https://api.test/ping',
      queryParams: [kv('a', '1')],
      headers: [kv('Accept', 'text/csv')],
    });
    fireEvent.change(screen.getByPlaceholderText('Value'), {
      target: { value: '2' },
    });
    await user.click(section('Query Parameters', 1));
    expect(values('Parameter')).toEqual([]);

    await user.click(section('Headers', 1));
    fireEvent.change(screen.getByPlaceholderText('Value'), {
      target: { value: 'text/html' },
    });
    await user.click(button('Send'));
    await screen.findByText('pong');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test/ping?a=2');
    expect(fetchMock.mock.calls[0][1]!.headers).toEqual({ Accept: 'text/html' });
  });

  it('sends parameters as edited after the URL was pasted', async () => {
    const { user } = setup();
    await user.click(urlInput());
    await user.paste('https://api.test/ping?page=1&b=2&c=3&tag=a&tag=b');
    fireEvent.change(screen.getAllByPlaceholderText('Value')[0], {
      target: { value: '99' },
    });
    const rows = contentOf(section('Query Parameters', 5));
    await user.click(within(rows).getAllByRole('checkbox')[1]);
    fireEvent.change(screen.getAllByPlaceholderText('Parameter')[2], {
      target: { value: 'renamed' },
    });
    expect(urlInput().value).toBe(
      'https://api.test/ping?page=99&renamed=3&tag=a&tag=b'
    );

    await user.click(button('Send'));
    await screen.findByText('pong');
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.test/ping?page=99&renamed=3&tag=a&tag=b'
    );
  });

  it('does not send a parameter whose row was removed', async () => {
    const { user } = setup();
    fireEvent.change(urlInput(), { target: { value: 'https://api.test/ping?a=1' } });
    const row = screen.getAllByPlaceholderText('Parameter')[0].parentElement!;
    await user.click(within(row).getByRole('button'));
    await user.click(button('Send'));
    await screen.findByText('pong');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test/ping');
  });

  it('sends to a host and port typed without a scheme', async () => {
    const { user } = setup({ url: 'localhost:3000/api' });
    await user.click(button('Send'));
    await screen.findByText('pong');
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3000/api');
    expect(urlInput().value).toBe('http://localhost:3000/api');
  });

  it('offers a body only for methods that have one and drops it afterwards', async () => {
    const { user } = setup({ url: 'https://api.test/ping' });
    expect(screen.queryByText('Request Body')).toBeNull();
    await choose(user, 'Method', 'POST');
    await choose(user, 'Type', 'raw');
    await choose(user, 'Method', 'PUT');
    expect(screen.queryByText('This request does not have a body')).toBeNull();
    await choose(user, 'Method', 'GET');
    expect(screen.queryByText('Request Body')).toBeNull();
    await choose(user, 'Method', 'POST');
    expect(screen.getByText('This request does not have a body')).toBeTruthy();
  });

  it('resets to an empty request', async () => {
    const { user } = setup({ url: 'https://api.test/ping', method: 'POST' });
    await user.click(button('Reset Tool'));
    expect(urlInput().value).toBe('');
    expect(method()).toBe('GET');
  });
});

describe('other languages', () => {
  /** What buttons, headings, lists and input fields say, without their numbers */
  function labels() {
    const texts = new Set<string>();
    document
      .querySelectorAll('button, h2, h3, label, option')
      .forEach((element) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) texts.add(walker.currentNode.textContent!.trim());
      });
    for (const name of ['placeholder', 'title', 'alt', 'aria-label']) {
      document
        .querySelectorAll(`[${name}]`)
        .forEach((element) => texts.add(element.getAttribute(name)!));
    }
    return texts;
  }
  async function labelsIn(path: string, send: string) {
    const texts = new Set<string>();
    fetchMock.mockImplementation(
      async () =>
        new Response('{"a":1}', { headers: { 'Content-Type': 'application/json' } })
    );
    const items = (['text', 'file'] as const).map((type) => ({ id: type, key: '', type }));
    for (const body of [
      { kind: 'none' },
      { kind: 'json', text: '{}' },
      { kind: 'multipart', items },
    ] as ApiTesterState['body'][]) {
      const { user, unmount } = setup(
        { method: 'POST', url: 'https://api.test/', queryParams: [kv('', '')], body },
        path
      );
      labels().forEach((text) => texts.add(text));
      if (body.kind === 'json') {
        await user.click(button(send));
        await screen.findByText('200 OK');
        labels().forEach((text) => texts.add(text));
      }
      unmount();
    }
    return texts;
  }
  // Names from HTTP and the file format, the same everywhere
  const NAMES = [
    ...['URL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
    ...['raw', 'JSON', 'x-www-form-urlencoded', 'form-data'],
    // Set by the libraries for toasts (sonner) and code (CodeMirror)
    ...['Notifications alt+T', 'Unfold line'],
  ];

  it.each([
    ['/ko-KR/api-tester/', '전송'],
    ['/ja-JP/api-tester/', '送信'],
    ['/zh-CN/api-tester/', '发送'],
    ['/es-ES/api-tester/', 'Enviar'],
  ])('%s has no English buttons, headings or fields', async (path, send) => {
    const english = await labelsIn(PATH, 'Send');
    for (const name of ['Query Parameters', 'Request Body', 'Copy as cURL', 'Pretty']) {
      expect(english).toContain(name);
    }
    const untranslated = [...(await labelsIn(path, send))].filter(
      (text) => /[a-z]{2}/i.test(text) && english.has(text) && !NAMES.includes(text)
    );
    expect(untranslated).toEqual([]);
  });

  it('reports the result of a pasted command in the language of the page', async () => {
    const { user } = setup({}, '/ko-KR/api-tester/');
    const input = screen.getByPlaceholderText('URL 입력 또는 cURL 명령어 붙여넣기');
    await user.click(input);
    await user.paste('curl https://api.test/');
    expect(await screen.findByText('cURL 명령어를 요청에 적용했습니다')).toBeTruthy();
    await user.click(input);
    await user.paste('curl\\ https://api.test/ -d a=1');
    expect(await screen.findByText(/^cURL 명령어를 읽지 못했습니다: ./)).toBeTruthy();
    expect(button('URL로 붙여넣기')).toBeTruthy();
  });
});

describe('cURL', () => {
  it('fills the form from a pasted command', async () => {
    const { user } = setup();
    await user.click(urlInput());
    await user.paste(
      `curl -X PATCH 'https://api.test/users/7' -H 'X-Token: abc' -H 'Content-Type: application/json' -d '{"a":1}'`
    );
    expect(await screen.findByText('cURL parsed and applied')).toBeTruthy();
    expect(urlInput().value).toBe('https://api.test/users/7');
    expect(method()).toBe('PATCH');
    await user.click(button('Send'));
    await screen.findByText('pong');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'PATCH',
      headers: { 'X-Token': 'abc', 'Content-Type': 'application/json' },
      body: '{"a":1}',
    });
  });

  it('brings the replaced request back, each time with one write', async () => {
    const before = {
      method: 'PUT' as const,
      url: 'https://api.test/old?a=1',
      queryParams: [kv('a', '1')],
      headers: [kv('X-Old', 'yes')],
      body: { kind: 'text' as const, text: 'old body' },
      followRedirects: true,
    };
    const { user } = setup(before);
    const key = buildToolStateKey('api-tester');
    const write = vi.spyOn(Storage.prototype, 'setItem');
    const writes = () => write.mock.calls.filter(([name]) => name === key).length;
    const stored = () => JSON.parse(localStorage.getItem(key)!).state;

    await user.click(urlInput());
    await user.paste("curl https://api.test/new -H 'X-New: 1'");
    expect(stored()).toMatchObject({ method: 'GET', url: 'https://api.test/new' });
    expect(writes()).toBe(1);

    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(writes()).toBe(2);
    expect(stored()).toMatchObject(before);
    expect(urlInput().value).toBe(before.url);
    expect(method()).toBe('PUT');
  });

  it('names what it could not take over from a command', async () => {
    const { user } = setup();
    await user.click(urlInput());
    await user.paste(
      "curl -k https://api.test/x -F 'title=Hi' -F 'photo=@me.png' -F 'scan=@a.pdf'"
    );
    expect(await screen.findByText('cURL parsed and applied')).toBeTruthy();
    expect(screen.getByText(/always checks the TLS certificate/)).toBeTruthy();
    expect(
      screen.getByText(/files of these fields were left out.*: photo, scan\./)
    ).toBeTruthy();
  });

  it('explains a command it cannot read and offers to paste it as a URL', async () => {
    const { user } = setup();
    await user.click(urlInput());
    // A shell reads "\ " as a space inside the name of the command
    const command = 'curl\\ https://api.test/ -d a=1';
    await user.paste(command);
    expect(await screen.findByText(/^cURL parse failed: /)).toBeTruthy();
    expect(urlInput().value).toBe('');
    await user.click(button('Paste as URL'));
    expect(urlInput().value).toBe(command);
  });

  it('continues with the request sent by the cURL parser, once', async () => {
    sessionStorage.setItem(
      SESSION_KEYS.apiTester.fromCurl,
      JSON.stringify({ method: 'DELETE', url: 'https://api.test/users/7' })
    );
    setup();
    await waitFor(() => expect(urlInput().value).toBe('https://api.test/users/7'));
    expect(method()).toBe('DELETE');
    expect(sessionStorage.getItem(SESSION_KEYS.apiTester.fromCurl)).toBeNull();
  });

  /** Opens a command in the cURL parser, hands it over and sends it. */
  async function sendFromParser(command: string) {
    const parser = renderApp(<curlParserTool.Component />, {
      pathname: '/curl/',
      state: { tool: 'curl-parser', input: command },
    });
    await parser.user.click(
      screen.getAllByRole('button').find((b) => b.textContent?.includes('API Tester'))!
    );
    parser.unmount();
    const { user } = setup();
    await user.click(button('Send'));
    await screen.findByText('pong');
    return fetchMock.mock.calls[0] as [string, RequestInit];
  }

  it('sends repeated query keys and form fields from the cURL parser', async () => {
    const [url, options] = await sendFromParser(
      "curl 'https://api.test/x?tag=a&tag=b%26c' -d 'n=1' --data-urlencode 'n=2 3'"
    );
    expect(url).toBe('https://api.test/x?tag=a&tag=b%26c');
    expect(options.method).toBe('POST');
    expect(options.headers).toEqual({
      'Content-Type': 'application/x-www-form-urlencoded',
    });
    expect([...new URLSearchParams(String(options.body))]).toEqual([
      ['n', '1'],
      ['n', '2 3'],
    ]);
  });

  it('sends multipart fields from the cURL parser', async () => {
    const [, options] = await sendFromParser(
      "curl https://api.test/x -F 'title=Hi' -F 'title=Yo'"
    );
    expect(options.method).toBe('POST');
    // The browser adds the type together with the boundary
    expect(options.headers).toEqual({});
    expect([...(options.body as FormData).entries()]).toEqual([
      ['title', 'Hi'],
      ['title', 'Yo'],
    ]);
  });

  it('reports a refused clipboard instead of a copy', async () => {
    const { user } = setup({ url: 'https://api.test/ping' });
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await user.click(button('Copy as cURL'));
    expect(await screen.findByText('Unable to copy to clipboard.')).toBeTruthy();
    expect(button('Copy as cURL').querySelector('.lucide-check')).toBeNull();
    expect(screen.queryByText('Copied to clipboard')).toBeNull();
  });

  it('copies the request as a command and confirms it for two seconds', async () => {
    const { user } = setup({
      url: 'https://api.test/ping',
      queryParams: [kv('a', '1')],
      headers: [],
      followRedirects: false,
    });
    await user.click(button('Copy as cURL'));
    expect(await navigator.clipboard.readText()).toBe(
      "curl -X GET 'https://api.test/ping?a=1'"
    );
    const check = () => button('Copy as cURL').querySelector('.lucide-check');
    expect(check()).not.toBeNull();
    await waitFor(() => expect(check()).toBeNull(), { timeout: 3000 });
  });
});

describe('blocked by CORS', () => {
  const block = () => fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

  it('retries through the extension and uses it for that origin from then on', async () => {
    const executed = installExtension();
    block();
    const { user } = setup({ url: 'https://api.test/ping' });
    await user.click(button('Send'));
    expect(await screen.findByText('CORS Error Detected')).toBeTruthy();

    await user.click(button('Retry with Extension'));
    expect(await screen.findByText('from extension')).toBeTruthy();
    expect(screen.queryByText('CORS Error Detected')).toBeNull();
    expect(executed()).toHaveLength(1);
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEYS.apiTester.corsAllowlist)!)
    ).toEqual(['https://api.test']);

    await user.click(button('Send'));
    await waitFor(() => expect(executed()).toHaveLength(2));
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('does not remember the origin when that is unchecked', async () => {
    const executed = installExtension();
    block();
    const { user } = setup({ url: 'https://api.test/ping' });
    await user.click(button('Send'));
    await screen.findByText('CORS Error Detected');
    await user.click(
      screen.getByRole('checkbox', { name: /Remember for this domain/ })
    );
    await user.click(button('Retry with Extension'));
    await screen.findByText('from extension');
    await user.click(button('Send'));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(executed()).toHaveLength(1);
  });

  it('keeps the error visible after the dialog is closed', async () => {
    block();
    const { user } = setup({ url: 'https://api.test/ping' });
    await user.click(button('Send'));
    await screen.findByText('CORS Error Detected');
    expect(screen.getByRole('link', { name: 'Install Chrome Extension' })).toBeTruthy();
    await user.click(button('Cancel'));
    expect(screen.queryByText('CORS Error Detected')).toBeNull();
    expect(screen.getByText('CORS_ERROR')).toBeTruthy();
  });

  it('closes with Escape and returns the focus to the Send button', async () => {
    block();
    const { user } = setup({ url: 'https://api.test/ping' });
    await user.click(button('Send'));
    await screen.findByRole('dialog', { name: 'CORS Error Detected' });
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button('Send'));
    expect(screen.getByText('CORS_ERROR')).toBeTruthy();
  });

  it('returns the focus to the field from which the request was sent', async () => {
    let fail = () => {};
    fetchMock.mockReturnValue(
      new Promise((_resolve, reject) => {
        fail = () => reject(new TypeError('Failed to fetch'));
      })
    );
    const { user } = setup({ url: 'https://api.test/ping' });
    await user.click(urlInput());
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    // Browsers take the focus from a disabled field, jsdom does not
    expect(urlInput().disabled).toBe(true);
    act(() => urlInput().blur());
    fail();
    await screen.findByRole('dialog', { name: 'CORS Error Detected' });
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(urlInput());
  });

  it('sends browser cookies only when asked to', async () => {
    const executed = installExtension();
    localStorage.setItem(
      STORAGE_KEYS.apiTester.corsAllowlist,
      '["https://api.test"]'
    );
    const { user } = setup({ url: 'https://api.test/ping' });
    const cookies = await screen.findByRole('checkbox', { name: 'Include Cookies' });
    await user.click(button('Send'));
    await screen.findByText('from extension');
    await user.click(cookies);
    await user.click(button('Send'));
    await waitFor(() => expect(executed()).toHaveLength(2));
    expect(
      executed().map(
        (message) =>
          (message.payload as { options: { includeCookies: boolean } }).options
            .includeCookies
      )
    ).toEqual([false, true]);
  });

  it('hides the cookie option without the extension', async () => {
    setup();
    expect(await screen.findByText('Not Connected')).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: 'Include Cookies' })).toBeNull();
  });
});

describe('history', () => {
  const saved = (overrides: Partial<HistoryItem['request']>): HistoryItem => ({
    id: 'h1',
    timestamp: 0,
    name: 'Saved',
    request: {
      method: 'POST',
      url: 'https://api.test/saved',
      headers: [],
      body: { kind: 'text', text: 'saved body' },
      ...overrides,
    },
  });
  const open = async (item: HistoryItem) => {
    localStorage.setItem(STORAGE_KEYS.apiTester.history, JSON.stringify([item]));
    const view = setup({ url: 'https://api.test/ping', queryParams: [kv('old', '1')] });
    await view.user.click(button(/^History/));
    await view.user.click(screen.getByText('Saved'));
    await view.user.click(button('Hide History'));
    return view;
  };

  it('restores a saved request', async () => {
    const { user } = await open(
      saved({
        url: 'https://api.test/saved?q=1',
        headers: [kv('X-A', 'b')],
      })
    );
    expect(urlInput().value).toBe('https://api.test/saved?q=1');
    expect(method()).toBe('POST');
    expect(values('Parameter')).toEqual(['q']);
    await user.click(button('Send'));
    await screen.findByText('pong');
    expect(fetchMock.mock.calls[0]).toMatchObject([
      'https://api.test/saved?q=1',
      { method: 'POST', body: 'saved body', headers: { 'X-A': 'b' } },
    ]);
  });

  it('repeats a sent request including its query', async () => {
    const { user } = setup({
      url: 'https://api.test/ping',
      queryParams: [kv('tag', 'a'), kv('tag', 'b')],
    });
    await user.click(button('Send'));
    await screen.findByText('pong');
    fireEvent.change(urlInput(), { target: { value: 'https://api.test/other' } });
    await user.click(button(/^History/));
    await user.click(screen.getByText('/ping?tag=a&tag=b'));
    await user.click(button('Hide History'));
    await user.click(button('Send'));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock.mock.calls[1][0]).toBe('https://api.test/ping?tag=a&tag=b');
    expect(storedHistory()).toHaveLength(1);
  });

  it('sends a file but stores only the row that asks for it', async () => {
    const { user, unmount } = setup({
      method: 'POST',
      url: 'https://api.test/ping',
      body: {
        kind: 'multipart',
        items: [
          { id: '1', key: 'title', type: 'text', textValue: 'Hi' },
          // As an earlier version has stored it
          {
            id: '2',
            key: 'doc',
            type: 'file',
            fileName: 'a.txt',
            fileData: 'c2VjcmV0',
            mimeType: 'text/plain',
          },
        ],
      },
    });
    expect(screen.getByText('a.txt')).toBeTruthy();
    fireEvent.change(urlInput(), { target: { value: 'https://api.test/ping2' } });
    await user.click(button('Send'));
    await screen.findByText('pong');
    const sent = fetchMock.mock.calls[0][1]!.body as FormData;
    expect(await (sent.get('doc') as File).text()).toBe('secret');

    const body = {
      kind: 'multipart',
      items: [
        { id: '1', key: 'title', type: 'text', textValue: 'Hi' },
        { id: '2', key: 'doc', type: 'file' },
      ],
    };
    expect(storedHistory()[0].request.body).toEqual(body);
    const stored = localStorage.getItem(buildToolStateKey('api-tester'))!;
    expect(JSON.parse(stored).state.body).toEqual(body);
    unmount();

    setup();
    expect(screen.getByDisplayValue('doc')).toBeTruthy();
    expect(screen.queryByText('a.txt')).toBeNull();
    expect(screen.getByText('No file chosen')).toBeTruthy();
  });

  it('opens when the stored history is null', () => {
    localStorage.setItem(STORAGE_KEYS.apiTester.history, 'null');
    setup();
    expect(button(/^History/)).toBeTruthy();
  });

  it('replaces parameters and headers the saved request does not have', async () => {
    const { user } = await open(saved({}));
    expect(values('Parameter')).toEqual(['']);
    await user.click(section('Headers', 1));
    expect(values('Header')).toEqual(['Content-Type']);
  });
});

describe('sending to other tools', () => {
  const request: Partial<ApiTesterState> = {
    method: 'POST',
    url: 'https://api.test:8443/v1/users',
    queryParams: [kv('a', '1'), kv('off', '1', false)],
    headers: [kv('X-A', 'b'), kv('X-Off', '1', false)],
    includeCookies: true,
  };
  const form: ApiTesterState['body'] = {
    kind: 'urlencoded',
    items: [kv('name', 'a&b'), kv('q', '한'), kv('off', '1', false)],
  };
  const FORM_TEXT = 'name=a%26b&q=%ED%95%9C';

  it.each<[string, ApiTesterState['body'], { mode: string; text: string }]>([
    ['JSON', { kind: 'json', text: '{"a":1}' }, { mode: 'json', text: '{"a":1}' }],
    ['text', { kind: 'text', text: 'hi' }, { mode: 'raw', text: 'hi' }],
    ['empty JSON', { kind: 'json', text: '' }, { mode: 'json', text: '' }],
    ['empty text', { kind: 'text', text: '' }, { mode: 'raw', text: '' }],
    ['form', form, { mode: 'form', text: FORM_TEXT }],
    ['no', { kind: 'none' }, { mode: 'raw', text: '' }],
  ])('hands a request with %s body to the burst test', async (_name, body, sent) => {
    const { user, location } = setup({ ...request, body });
    await user.click(button('Burst Test'));
    expect(location().pathname).toBe('/api-burst-test/');
    expect(location().state).toMatchObject({
      tool: 'api-burst-test',
      method: 'POST',
      url: 'https://api.test:8443/v1/users',
      params: [{ key: 'a', value: '1', enabled: true }],
      headers: [{ key: 'X-A', value: 'b', enabled: true }],
      body: sent,
      includeCookies: true,
    });
    expect(location().state.params).toHaveLength(1);
    expect(location().state.headers).toHaveLength(1);
  });

  it.each<[string, string, object]>([
    ['Burst Test', 'url', { url: 'https://api.test/x' }],
    ['Send to API Diff', 'path', { path: '/x', domainA: 'https://api.test' }],
  ])('%s receives the query once, not also in the %s', async (name, _field, address) => {
    const { user, location } = setup({
      url: 'https://api.test/x?a=1',
      queryParams: [kv('a', '1')],
    });
    await user.click(button(name));
    if (name !== 'Burst Test') await user.click(menuItem('Set as Domain A'));
    expect(location().state).toMatchObject({
      ...address,
      params: [{ key: 'a', value: '1' }],
    });
  });

  it.each([
    ['Burst Test', 'body', { mode: 'form', text: 'a=1' }],
    ['Send to API Diff', 'body', 'a=1'],
  ])('%s does not receive form fields labelled as JSON', async (name, _field, body) => {
    const { user, location } = setup({
      method: 'POST',
      url: 'https://api.test/x',
      headers: [kv('Content-Type', 'application/json'), kv('X-A', 'b')],
      body: { kind: 'urlencoded', items: [kv('a', '1')] },
    });
    await user.click(button(name));
    if (name !== 'Burst Test') await user.click(menuItem('Set as Domain A'));
    expect(location().state.body).toEqual(body);
    expect(location().state.headers).toMatchObject([
      { key: 'Content-Type', value: 'application/x-www-form-urlencoded' },
      { key: 'X-A', value: 'b' },
    ]);
  });

  it('starts the burst test with a load that HTTP/1.1 allows', async () => {
    const first = setup(request);
    await first.user.click(button('Burst Test'));
    const { state } = first.location();
    first.unmount();
    renderApp(<apiBurstTestTool.Component />, { pathname: '/api-burst-test/', state });
    expect(screen.getByDisplayValue('https://api.test:8443/v1/users')).toBeTruthy();
    const concurrency = screen
      .getAllByRole<HTMLInputElement>('spinbutton')
      .find((input) => input.max === '6')!;
    expect(concurrency.value).toBe('5');
  });

  it.each(['Burst Test', 'Send to API Diff'])(
    '%s warns that a multipart body stays behind',
    async (name) => {
      const { user } = setup({
        ...request,
        body: {
          kind: 'multipart',
          items: [{ id: '1', key: 'a', type: 'text', textValue: '1' }],
        },
      });
      await user.click(button(name));
      if (name !== 'Burst Test') await user.click(menuItem('Set as Domain A'));
      expect(await screen.findByText(/^The multipart body was left out/)).toBeTruthy();
    }
  );

  it('hands over no parameters or headers when none are in use', async () => {
    const { user, location } = setup({ url: 'https://api.test/', headers: [] });
    await user.click(button('Burst Test'));
    expect(location().state).toMatchObject({ params: [], headers: [] });
  });

  // API Diff takes a body without a type for JSON, so the type goes along
  it.each<['A' | 'B', ApiTesterState['body'], string, string[]]>([
    ['A', { kind: 'json', text: '{"a":1}' }, '{"a":1}', ['application/json']],
    ['B', form, FORM_TEXT, ['application/x-www-form-urlencoded']],
    ['A', { kind: 'text', text: 'hi' }, 'hi', ['text/plain']],
    ['A', { kind: 'text', text: '' }, '', []],
  ])('hands the request to API Diff as domain %s', async (side, body, text, types) => {
    const { user, location } = setup({ ...request, body });
    await user.click(button('Send to API Diff'));
    await user.click(menuItem(`Set as Domain ${side}`));
    expect(location().pathname).toBe('/api-diff/');
    expect(location().state).toMatchObject({
      tool: 'api-diff',
      method: 'POST',
      path: '/v1/users',
      params: [{ key: 'a', value: '1' }],
      headers: [
        { key: 'X-A', value: 'b' },
        ...types.map((value) => ({ key: 'Content-Type', value })),
      ],
      body: text,
      domainA: side === 'A' ? 'https://api.test:8443' : '',
      domainB: side === 'B' ? 'https://api.test:8443' : '',
      includeCookies: true,
    });
    expect(await screen.findByText(`Sent to API Diff as Domain ${side}`)).toBeTruthy();
    expect(screen.queryByRole('menuitem')).toBeNull();
  });

  it('gives API Diff an empty row to fill in and keeps an incomplete address', async () => {
    const { user, location } = setup({ url: '/v1/users', headers: [] });
    await user.click(button('Send to API Diff'));
    await user.click(menuItem('Set as Domain A'));
    expect(location().state).toMatchObject({
      path: '/v1/users',
      domainA: '',
      params: [{ key: '', value: '' }],
      headers: [{ key: '', value: '' }],
    });
  });

  it('closes the API Diff menu on a click elsewhere', async () => {
    const { user } = setup(request);
    await user.click(button('Send to API Diff'));
    // Pressing inside the menu keeps it open
    fireEvent.mouseDown(menuItem('Set as Domain A'));
    expect(menuItem('Set as Domain A')).toBeTruthy();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menuitem')).toBeNull();
  });
});

describe('sharing', () => {
  /** Copies the share link and returns the request stored in it. */
  async function share(state: Partial<ApiTesterState>) {
    const { user } = setup(state);
    await user.click(button('Share State'));
    await user.click(button('Copy Link'));
    const url = new URL(await navigator.clipboard.readText());
    expect(url.pathname).toBe(PATH);
    const payload = new URLSearchParams(url.hash.slice(1)).get('d')!;
    return decodeSharePayload<Partial<ApiTesterState>>(payload, 'api-tester')!;
  }

  it('shares only what is needed to repeat the request', async () => {
    expect(
      await share({
        method: 'POST',
        url: 'https://api.test/x',
        queryParams: [kv('a', '1'), kv('off', '1', false)],
        headers: [
          kv('Content-Type', 'application/json'),
          kv('X-A', 'b'),
          kv('X-Off', '1', false),
        ],
        body: { kind: 'json', text: '{}' },
      })
    ).toEqual({
      method: 'POST',
      url: 'https://api.test/x',
      includeCookies: false,
      queryParams: [{ key: 'a', value: '1', enabled: true }],
      headers: [{ key: 'X-A', value: 'b', enabled: true }],
      body: { kind: 'json', text: '{}' },
    });
  });

  it('does not bring back unticked parameters through the URL', async () => {
    expect(
      await share({
        url: 'https://api.test/x?page=1&b=2',
        queryParams: [kv('page', '99'), kv('b', '2', false)],
      })
    ).toMatchObject({
      url: 'https://api.test/x',
      queryParams: [{ key: 'page', value: '99', enabled: true }],
    });
  });

  it('leaves out empty parts', async () => {
    expect(await share({ url: 'https://api.test/x' })).toEqual({
      method: 'GET',
      url: 'https://api.test/x',
      includeCookies: false,
    });
  });

  it('does not give the receiver a default header that is not in use', async () => {
    const shared = await share({ url: 'https://api.test/x', headers: [] });
    expect(shared.headers).toEqual([]);
  });

  it('keeps the JSON type of a plain text body', async () => {
    const shared = await share({
      method: 'POST',
      url: 'https://api.test/x',
      headers: [kv('Content-Type', 'application/json'), kv('X-A', 'b')],
      body: { kind: 'text', text: '{}' },
    });
    expect(shared.headers).toEqual([
      { key: 'Content-Type', value: 'application/json', enabled: true },
      { key: 'X-A', value: 'b', enabled: true },
    ]);
  });

  it('keeps the saved request when a shared one is only opened', () => {
    const hash = buildShareHash({
      tool: 'api-tester',
      state: {
        url: 'https://api.test/shared',
        queryParams: [{ key: 'a', value: '1', enabled: true }],
      },
    });
    setup({ url: 'https://api.test/mine' }, `${PATH}${hash}`);
    expect(urlInput().value).toBe('https://api.test/shared');
    const saved = JSON.parse(
      localStorage.getItem(buildToolStateKey('api-tester'))!
    ) as { state: ApiTesterState };
    expect(saved.state.url).toBe('https://api.test/mine');
  });

  it('shares enabled form fields', async () => {
    const { body } = await share({
      method: 'POST',
      body: { kind: 'urlencoded', items: [kv('a', '1'), kv('off', '1', false)] },
    });
    expect(body).toEqual({
      kind: 'urlencoded',
      items: [{ key: 'a', value: '1', enabled: true }],
    });
  });

  it('shares multipart text but never files', async () => {
    const { body } = await share({
      method: 'POST',
      body: {
        kind: 'multipart',
        items: [
          { id: '1', key: 'title', type: 'text', textValue: 'Hi' },
          { id: '2', key: 'doc', type: 'file', fileName: 'a', fileData: 'c2VjcmV0' },
        ],
      },
    });
    expect(body).toMatchObject({
      kind: 'multipart',
      items: [{ key: 'title', type: 'text', textValue: 'Hi' }],
    });
    expect(JSON.stringify(body)).not.toContain('c2VjcmV0');
  });

  it.each<ApiTesterState['body']>([
    { kind: 'urlencoded', items: [kv('off', '1', false)] },
    { kind: 'multipart', items: [{ id: '1', key: 'doc', type: 'file' }] },
  ])('leaves out a $kind body without shareable fields', async (body) => {
    expect(await share({ method: 'POST', body })).not.toHaveProperty('body');
  });

  it('opens shared form fields that can be edited one by one', async () => {
    const hash = buildShareHash({
      tool: 'api-tester',
      state: {
        method: 'POST',
        url: 'https://api.test/x',
        body: {
          kind: 'urlencoded',
          items: [
            { key: 'a', value: '1', enabled: true },
            { key: 'b', value: '2', enabled: true },
          ],
        },
      },
    });
    const { user } = setup({}, `${PATH}${hash}`);
    fireEvent.change(screen.getAllByPlaceholderText('Key')[0], {
      target: { value: 'first' },
    });
    expect(values('Key')).toEqual(['first', 'b']);
    await user.click(button('Send'));
    await screen.findByText('pong');
    expect(String(fetchMock.mock.calls[0][1]!.body)).toBe('first=1&b=2');
  });

  it.each([
    ['current', { type: 'text' }],
    ['older', {}],
  ])('opens multipart text of %s links as text', async (_name, type) => {
    const hash = buildShareHash({
      tool: 'api-tester',
      state: {
        method: 'POST',
        url: 'https://api.test/x',
        body: {
          kind: 'multipart',
          items: [
            { key: 'title', textValue: 'Hi', ...type },
            { key: 'note', textValue: 'Yo', ...type },
          ],
        },
      },
    });
    const { user } = setup({}, `${PATH}${hash}`);
    expect(screen.getAllByRole('button', { name: 'Type Text' })).toHaveLength(2);
    fireEvent.change(screen.getAllByPlaceholderText('Key')[0], {
      target: { value: 'first' },
    });
    await user.click(button('Send'));
    await screen.findByText('pong');
    const form = fetchMock.mock.calls[0][1]!.body as FormData;
    expect([...form.entries()]).toEqual([
      ['first', 'Hi'],
      ['note', 'Yo'],
    ]);
  });

  it('opens a shared request whose rows can be edited one by one', async () => {
    const hash = buildShareHash({
      tool: 'api-tester',
      state: {
        method: 'PUT',
        url: 'https://api.test/x',
        queryParams: [
          { key: 'a', value: '1', enabled: true },
          { key: 'b', value: '2', enabled: true },
        ],
        headers: [{ key: 'X-A', value: 'b', enabled: true }],
      },
    });
    const { user } = setup({}, `${PATH}${hash}`);
    expect(urlInput().value).toBe('https://api.test/x');
    expect(method()).toBe('PUT');

    const rows = contentOf(section('Query Parameters', 2));
    await user.click(within(rows).getAllByRole('checkbox')[0]);
    expect(section('Query Parameters', 1)).toBeTruthy();
    await user.click(button('Send'));
    await screen.findByText('pong');
    expect(fetchMock.mock.calls[0]).toMatchObject([
      'https://api.test/x?b=2',
      { method: 'PUT', headers: { 'X-A': 'b' } },
    ]);
  });
});
