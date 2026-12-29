import { screen, waitFor } from '@testing-library/react';
import { EditorView } from '@uiw/react-codemirror';
import { toast } from 'sonner';
import { describe, expect, it, vi } from 'vitest';
import type { HttpFailure } from '@/lib/http';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import type { ResponseData } from '../types';
import { ResponseViewer } from './ResponseViewer';

// jsdom has no text layout, which CodeMirror asks for
Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList;

const response = (overrides: Partial<ResponseData> = {}): ResponseData => ({
  id: 'r',
  ok: true,
  status: 200,
  statusText: '',
  headers: { 'content-type': 'text/plain; charset=utf-8' },
  body: { kind: 'text', data: 'hello' },
  timingMs: 42,
  method: 'cors',
  ...overrides,
});
const typed = (type: string, data: string) =>
  response({ headers: { 'content-type': type }, body: { kind: 'text', data } });

const setup = (data: ResponseData | null, isLoading = false, entry = '/api-tester/') =>
  renderApp(<ResponseViewer response={data} isLoading={isLoading} />, entry);

const bytesOf = (blob: Blob) =>
  new Promise<number[]>((resolve) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve([...new Uint8Array(reader.result as ArrayBuffer)]);
    reader.readAsArrayBuffer(blob);
  });

const editorText = () =>
  EditorView.findFromDOM(
    document.querySelector<HTMLElement>('.cm-editor')!
  )!.state.doc.toString();

describe('without a response', () => {
  it('invites to send a request', () => {
    setup(null);
    expect(screen.getByText('Send a request to see the response')).toBeTruthy();
  });

  it('shows progress instead of an older response', () => {
    setup(response(), true);
    expect(screen.getByText('Sending request...')).toBeTruthy();
    expect(screen.queryByText('hello')).toBeNull();
  });
});

describe('failed requests', () => {
  const failure = (code: string, message: string, more: Partial<HttpFailure> = {}) =>
    response({
      ok: false,
      status: undefined,
      body: undefined,
      error: { code, message, ...more },
    });

  it.each([
    ['CANCELLED', 'x', 'Request cancelled'],
    ['CORS_ERROR', 'x', /may be due to CORS restrictions/],
    ['NETWORK_ERROR', 'x', 'Network error'],
    ['UNKNOWN_ERROR', 'x', 'An unknown error occurred'],
    ['EXTENSION_ERROR', 'x', 'Extension request failed'],
    ['INVALID_URL', 'The address is invalid', 'The address is invalid'],
  ])('explains %s', (code, message, shown) => {
    setup(failure(code, message));
    expect(screen.getByText(code)).toBeTruthy();
    expect(screen.getByText(shown)).toBeTruthy();
    expect(screen.getByText('42ms')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Details' })).toBeNull();
  });

  it.each([
    ['TIMEOUT', { timeoutMs: 5000 }, 'Request timeout after 5,000ms'],
    [
      'PERMISSION_DENIED',
      { origin: 'http://localhost:3000' },
      'Permission denied for http://localhost:3000. Please grant permission and try again.',
    ],
    [
      'PERMISSION_DENIED',
      { origin: 'https://api.example.com:8443' },
      'Permission denied for https://api.example.com:8443. Please grant permission and try again.',
    ],
  ])('explains %s with %o', (code, more, shown) => {
    setup(failure(code, 'x', more));
    expect(screen.getByText(code)).toBeTruthy();
    expect(screen.getByText(shown)).toBeTruthy();
    expect(screen.getByText('42ms')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Details' })).toBeNull();
  });

  it('translates the explanation', () => {
    localStorage.setItem(STORAGE_KEYS.common.locale, 'ko-KR');
    setup(failure('TIMEOUT', 'x', { timeoutMs: 5000 }), false, '/ko-KR/api-tester/');
    expect(screen.queryByText('Request timeout after 5,000ms')).toBeNull();
    expect(screen.getByText(/[가-힣].*5,000ms|5,000ms.*[가-힣]/)).toBeTruthy();
  });

  it('shows and hides the technical details', async () => {
    const { user } = setup(failure('EXTENSION_ERROR', 'x', { details: 'Method: PATCH' }));
    expect(screen.queryByText('Method: PATCH')).toBeNull();
    const toggle = screen.getByRole('button', { name: 'Details' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await user.click(toggle);
    expect(screen.getByText('Method: PATCH')).toBeTruthy();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    await user.click(toggle);
    expect(screen.queryByText('Method: PATCH')).toBeNull();
  });

  it('leaves out an unknown duration', () => {
    setup({ ...failure('NETWORK_ERROR', 'x'), timingMs: undefined });
    expect(screen.queryByText(/\dms$/)).toBeNull();
  });
});

describe('response summary', () => {
  it('shows status, duration, size, type and transport', () => {
    setup(
      response({ status: 404, ok: false, body: { kind: 'text', data: '한글' } })
    );
    expect(screen.getByText('404 Not Found')).toBeTruthy();
    expect(screen.getByText('42ms')).toBeTruthy();
    // Two Hangul syllables take three UTF-8 bytes each
    expect(screen.getByText('6 B')).toBeTruthy();
    expect(screen.getByText('text/plain')).toBeTruthy();
    expect(screen.getByText('via cors')).toBeTruthy();
  });

  it('leaves out what the response does not have', () => {
    setup({ id: 'r', ok: true, status: 204 });
    expect(screen.getByText('204 No Content')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Headers 0' })).toBeTruthy();
    expect(screen.queryByText(/^\d+ B$|ms$|^via/)).toBeNull();
  });

  it('does not call an empty response binary', () => {
    setup(
      response({
        status: 204,
        headers: {},
        body: { kind: 'base64', data: '' },
      })
    );
    expect(screen.getByText('204 No Content')).toBeTruthy();
    expect(screen.queryByText(/Binary response/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull();
  });

  it('lists the headers and copies them', async () => {
    const { user } = setup(
      response({ headers: { 'content-type': 'text/plain', 'x-trace': 't1' } })
    );
    await user.click(screen.getByRole('tab', { name: 'Headers 2' }));
    expect(
      screen.getAllByRole('row').map((line) =>
        [...line.querySelectorAll('th, td')]
          .slice(0, 2)
          .map((cell) => cell.textContent)
      )
    ).toEqual([
      ['Header', 'Value'],
      ['content-type', 'text/plain'],
      ['x-trace', 't1'],
    ]);
    expect(screen.queryByText('hello')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await navigator.clipboard.readText()).toBe(
      'content-type: text/plain\nx-trace: t1'
    );
    await user.click(screen.getByRole('tab', { name: 'Body' }));
    expect(screen.getByText('hello')).toBeTruthy();
  });
});

it('shows an error and no check mark when copying fails', async () => {
  const error = vi.spyOn(toast, 'error');
  const success = vi.spyOn(toast, 'success');
  const { user } = setup(response());
  const check = () => document.querySelector('.lucide-check');
  await user.click(screen.getByRole('button', { name: 'Copy' }));
  expect(check()).not.toBeNull();
  await waitFor(() => expect(check()).toBeNull(), { timeout: 3000 });
  success.mockClear();

  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
  await user.click(screen.getByRole('button', { name: 'Copy' }));
  expect(error).toHaveBeenCalledExactlyOnceWith('Unable to copy to clipboard.');
  expect(success).not.toHaveBeenCalled();
  expect(check()).toBeNull();
});

describe('JSON', () => {
  const RAW = '{"name":"Kim","tags":[1]}';
  const PRETTY = '{\n  "name": "Kim",\n  "tags": [\n    1\n  ]\n}';

  it.each(['light', 'dark'])('offers tree, pretty and raw views (%s)', async (theme) => {
    localStorage.setItem(STORAGE_KEYS.common.theme, theme);
    const { user } = setup(typed('application/json', RAW));
    expect(screen.getByText('"Kim"')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Pretty' }));
    expect(editorText()).toBe(PRETTY);
    await user.click(screen.getByRole('button', { name: 'Raw' }));
    expect(screen.getByText(RAW)).toBeTruthy();
  });

  it('copies formatted JSON and confirms it for two seconds', async () => {
    const { user } = setup(typed('application/json', RAW));
    const copy = screen.getByRole('button', { name: 'Copy' });
    const icon = copy.innerHTML;
    await user.click(copy);
    expect(await navigator.clipboard.readText()).toBe(PRETTY);
    expect(copy.innerHTML).not.toBe(icon);
    await waitFor(() => expect(copy.innerHTML).toBe(icon), { timeout: 3000 });
  });

  it('keeps the digits of large numbers in every view, in copies and in the JSON viewer', async () => {
    const pretty = '{\n  "id": 9007199254740993,\n  "max": 1e400\n}';
    const { user, location } = setup(
      typed('application/json', '{"id":9007199254740993,"max":1e400}')
    );
    expect(document.querySelector('.json-tree-view')?.textContent).toBe(
      '▾{"id":9007199254740993,"max":1e400}'
    );
    await user.click(screen.getByRole('button', { name: 'Pretty' }));
    expect(editorText()).toBe(pretty);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await navigator.clipboard.readText()).toBe(pretty);
    await user.click(screen.getByRole('button', { name: /JSON/ }));
    expect(location().state).toMatchObject({ input: pretty });
  });

  it('opens in the JSON viewer in the current language', async () => {
    localStorage.setItem(STORAGE_KEYS.common.locale, 'ko-KR');
    const { user, location } = setup(
      typed('application/json', RAW),
      false,
      '/ko-KR/api-tester/'
    );
    await user.click(screen.getByRole('button', { name: /JSON/ }));
    expect(location().pathname).toBe('/ko-KR/json/');
    expect(location().state).toMatchObject({ input: PRETTY });
  });
});

describe('YAML', () => {
  const YAML = 'a: 1\nb: 2\n';

  it.each(['light', 'dark'])('shows and copies the source (%s)', async (theme) => {
    localStorage.setItem(STORAGE_KEYS.common.theme, theme);
    const { user } = setup(typed('text/yaml', YAML));
    expect(editorText()).toBe(YAML);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await navigator.clipboard.readText()).toBe(YAML);
  });

  it('opens in the YAML converter', async () => {
    const { user, location } = setup(typed('text/yaml', YAML));
    await user.click(screen.getByRole('button', { name: 'Open in YAML Converter' }));
    expect(location().pathname).toBe('/yaml/');
    expect(location().state).toMatchObject({ source: YAML, direction: 'yaml2json' });
  });
});

describe('text, images and files', () => {
  it('shows and copies plain text', async () => {
    const { user } = setup(response());
    expect(screen.getByText('hello')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tree' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await navigator.clipboard.readText()).toBe('hello');
  });

  it('shows images', () => {
    setup(
      response({
        headers: { 'content-type': 'image/png' },
        body: { kind: 'base64', data: 'AP8Q' },
      })
    );
    expect(screen.getByRole('img', { name: 'Response' }).getAttribute('src')).toBe(
      'data:image/png;base64,AP8Q'
    );
  });

  it.each([
    ['application/pdf', 'application/pdf'],
    [undefined, 'application/octet-stream'],
  ])('offers binary data of type %s as a file', async (type, blobType) => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:x');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    let download = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      download = `${this.download} ${this.href}`;
    });
    const { user } = setup(
      response({
        headers: type ? { 'content-type': type } : undefined,
        body: { kind: 'base64', data: 'AP8Q' }, // 00 ff 10
      })
    );
    expect(screen.getByText('Binary response (3 B)')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Download' }));
    expect(download).toBe('response.bin blob:x');
    const [blob] = createObjectURL.mock.calls[0];
    expect([blob.type, blob.size]).toEqual([blobType, 3]);
    expect(await bytesOf(blob)).toEqual([0, 255, 16]);
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:x');

    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await navigator.clipboard.readText()).toBe('AP8Q');
  });
});
