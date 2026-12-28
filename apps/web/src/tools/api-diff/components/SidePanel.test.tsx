import { act, screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { useState, type ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import type { ResponseError, ResponseSide, ResponseTab } from '../types';
import { SidePanel } from '.';

const json = (value: unknown): ResponseSide => ({
  ok: true,
  status: 200,
  elapsedMs: 1500,
  sizeBytes: 2048,
  headers: { 'content-type': 'application/json', 'x-id': '7' },
  rawBody: JSON.stringify(value),
  parsedJson: value,
  method: 'direct',
});
const failed = (overrides: Partial<ResponseSide> = {}): ResponseSide => ({
  ok: false,
  status: null,
  elapsedMs: 3,
  sizeBytes: null,
  headers: {},
  rawBody: null,
  error: { code: 'NETWORK_ERROR', message: 'socket closed' },
  ...overrides,
});

function setup(props: Partial<ComponentProps<typeof SidePanel>> = {}, entry = '/') {
  function Host() {
    const [tab, setTab] = useState<ResponseTab>('body');
    return (
      <SidePanel
        side="A"
        domain="https://a.dev"
        response={null}
        activeTab={tab}
        onTabChange={setTab}
        method="POST"
        path="/users"
        params={[]}
        headers={[]}
        body='{"n":1}'
        {...props}
      />
    );
  }
  return renderApp(<Host />, entry);
}
const tab = (name: string) => screen.getAllByRole('button', { name })[0];
const originalCreate = URL.createObjectURL;
const originalRevoke = URL.revokeObjectURL;

beforeEach(() => {
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});
afterEach(() => {
  URL.createObjectURL = originalCreate;
  URL.revokeObjectURL = originalRevoke;
  document.documentElement.classList.remove('dark');
});

describe('response summary', () => {
  it('waits for a response', () => {
    setup();
    expect(screen.getByText('Response A')).toBeTruthy();
    expect(screen.getByText('https://a.dev')).toBeTruthy();
    expect(screen.getByText('No response yet')).toBeTruthy();
    expect(screen.queryByTitle('Copy')).toBeNull();
  });

  it('shows status, time, size and how the request was sent', () => {
    setup({ response: { ...json({}), method: 'extension' } });
    for (const text of ['200', '1.50s', '2 KB', 'via Extension']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });
});

describe('body tab', () => {
  it('renders every JSON type in the tree and links URLs', () => {
    const { container } = setup({
      response: json({
        s: 'text',
        n: 1.5,
        t: true,
        z: null,
        url: 'https://yowu.dev/x',
        list: [1, [], {}],
      }),
    });
    const tree = container.querySelector('.font-mono.text-sm')!;
    expect(JSON.parse(tree.textContent!)).toEqual({
      s: 'text',
      n: 1.5,
      t: true,
      z: null,
      url: 'https://yowu.dev/x',
      list: [1, [], {}],
    });
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('https://yowu.dev/x');
    expect(link.getAttribute('rel')).toContain('noopener');
  });

  it('highlights only the fields that differ', () => {
    setup({
      response: json({ same: 'x', user: { name: 'Kim' }, list: [10, 20], flag: false }),
      differentFields: [
        { path: 'user.name', valueA: 'Kim', valueB: 'Lee' },
        { path: 'list[1]', valueA: 20, valueB: undefined },
        { path: 'flag', valueA: false, valueB: true },
      ],
    });
    const marked = (text: string) => screen.getByText(text).className.includes('bg-yellow-100');
    for (const text of ['"name"', '"Kim"', '20', '"flag"', 'false']) {
      expect([text, marked(text)]).toEqual([text, true]);
    }
    for (const text of ['"same"', '"x"', '"user"', '10']) {
      expect([text, marked(text)]).toEqual([text, false]);
    }
  });

  it('highlights differences inside a top-level array', () => {
    setup({
      side: 'B',
      response: json([{ id: 'a' }, { id: 'b' }]),
      differentFields: [{ path: '[1].id', valueA: 'x', valueB: 'b' }],
    });
    expect(screen.getByText('"b"').className).toContain('bg-yellow-100');
    expect(screen.getByText('"a"').className).not.toContain('bg-yellow-100');
  });

  it('highlights a null and an empty or replaced container that differ in an array', () => {
    const { container } = setup({
      response: json([null, [], {}, [7], null]),
      differentFields: [
        { path: '[0]', valueA: null, valueB: 1 },
        { path: '[1]', valueA: [], valueB: 1 },
        { path: '[2]', valueA: {}, valueB: 1 },
        { path: '[3]', valueA: [7], valueB: 1 },
      ],
    });
    const marked = [...container.querySelectorAll('.bg-yellow-100')].map((e) => e.textContent);
    expect(marked).toEqual(['null', '[]', '{}', '[7]']);
  });

  it('highlights a key with a dot without marking the nested field of the same name', () => {
    setup({
      response: json({ 'a.b': 1, a: { b: 2 }, '': 3 }),
      differentFields: [
        { path: '["a.b"]', valueA: 1, valueB: 9 },
        { path: '[""]', valueA: 3, valueB: 9 },
      ],
    });
    const marked = (text: string) => screen.getByText(text).className.includes('bg-yellow-100');
    expect(['1', '2', '3'].map(marked)).toEqual([true, false, true]);
  });

  it('shows and copies large integers exactly in every view', async () => {
    const { user, container } = setup({
      response: { ...json({ id: 9007199254740992 }), rawBody: '{"id":9007199254740993}' },
    });
    expect(screen.getByText('9007199254740993')).toBeTruthy();
    await user.click(screen.getByTitle('Copy'));
    expect(await navigator.clipboard.readText()).toBe('{\n  "id": 9007199254740993\n}');
    await user.click(screen.getByRole('button', { name: 'Pretty' }));
    expect(container.querySelector('.cm-content')!.textContent).toContain('9007199254740993');
  });

  it('switches between tree, indented and raw JSON', async () => {
    const { user, container } = setup({ response: json({ a: { b: 1 } }) });
    await user.click(screen.getByRole('button', { name: 'Pretty' }));
    const lines = [...container.querySelectorAll('.cm-line')].map((l) => l.textContent);
    expect(lines).toEqual(['{', '  "a": {', '    "b": 1', '  }', '}']);
    await user.click(screen.getAllByRole('button', { name: 'Raw' })[1]);
    expect(screen.getByText('{"a":{"b":1}}').tagName).toBe('PRE');
    await user.click(screen.getByRole('button', { name: 'Tree' }));
    expect(screen.getByText('"b"')).toBeTruthy();
  });

  it('follows a change to the dark theme in the indented view', async () => {
    const { user, container } = setup({ response: json({ a: 1 }) });
    await user.click(screen.getByRole('button', { name: 'Pretty' }));
    const editorClass = () => container.querySelector('.cm-editor')!.className;
    const light = editorClass();
    act(() => document.documentElement.classList.add('dark'));
    await waitFor(() => expect(editorClass()).not.toBe(light));
  });

  it('shows a body that is not JSON as text', () => {
    setup({ response: { ...json(undefined), rawBody: '<h1>Hi</h1>' } });
    expect(screen.getByText(/Response is not valid JSON/)).toBeTruthy();
    expect(screen.getByText('<h1>Hi</h1>')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tree' })).toBeNull();
  });
});

describe('other tabs', () => {
  it('lists response headers', async () => {
    const { user } = setup({ response: json({}) });
    await user.click(tab('Headers'));
    const row = screen.getByRole('row', { name: /x-id/ });
    expect(within(row).getAllByRole('cell').map((c) => c.textContent)).toEqual(['x-id', '7']);
  });

  it('shows the unformatted body and the matching cURL command', async () => {
    const { user } = setup({ response: json({ a: 1 }) });
    await user.click(tab('Raw'));
    expect(screen.getByText('{"a":1}')).toBeTruthy();
    await user.click(tab('Curl'));
    const command = screen.getByText(/^curl/).textContent;
    expect(command).toContain("'https://a.dev/users'");
    expect(command).toContain('-X POST');
    expect(command).toContain(`-d '{"n":1}'`);
  });

  it('says when headers or body are empty', async () => {
    const { user } = setup({ response: { ...json(undefined), headers: {}, rawBody: '' } });
    await user.click(tab('Headers'));
    expect(screen.getByText('No headers')).toBeTruthy();
    await user.click(tab('Raw'));
    expect(screen.getByText('No body')).toBeTruthy();
  });
});

describe('failed requests', () => {
  it('explains the error and toggles its technical message', async () => {
    const { user } = setup({ response: failed() });
    expect(screen.getByText('Network error')).toBeTruthy();
    expect(screen.queryByText('socket closed')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Show details' }));
    expect(screen.getByText('socket closed')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Hide details' }));
    expect(screen.queryByText('socket closed')).toBeNull();
  });

  it.each<[ResponseError, string]>([
    [{ code: 'TIMEOUT' }, '10초 안에 응답이 오지 않아 요청을 중단했습니다.'],
    [
      { code: 'CORS_ERROR' },
      '요청 실패. CORS 제한으로 인한 것일 수 있습니다. Extension 모드를 사용해 보세요.',
    ],
    [
      { code: 'PERMISSION_DENIED', origin: 'https://b.dev' },
      'https://b.dev에 대한 권한이 거부되었습니다. 권한을 부여하고 다시 시도해 주세요.',
    ],
    [
      { code: 'PERMISSION_DENIED' },
      'https://a.dev에 대한 권한이 거부되었습니다. 권한을 부여하고 다시 시도해 주세요.',
    ],
    [{ code: 'NETWORK_ERROR' }, '네트워크 오류'],
    [{ code: 'CANCELLED' }, '요청이 취소되었습니다'],
    [{ code: 'UNKNOWN' }, '알 수 없는 오류가 발생했습니다'],
  ])('explains %j in the language of the page', (error, text) => {
    setup({ response: failed({ error }) }, '/ko-KR/');
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('offers no details when there are none', () => {
    setup({ response: failed({ error: { code: 'NETWORK_ERROR' } }) });
    expect(screen.getByText('Network error')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Show details' })).toBeNull();
  });
});

describe('copy and download', () => {
  it('copies what the current tab shows', async () => {
    const { user } = setup({ response: json({ a: 1 }) });
    const copy = async () => {
      await user.click(screen.getByTitle('Copy'));
      return navigator.clipboard.readText();
    };
    expect(await copy()).toBe('{\n  "a": 1\n}');
    await user.click(tab('Headers'));
    expect(await copy()).toBe('content-type: application/json\nx-id: 7');
    await user.click(tab('Raw'));
    expect(await copy()).toBe('{"a":1}');
    await user.click(tab('Curl'));
    expect(await copy()).toMatch(/^curl [^]*https:\/\/a\.dev\/users/);
    expect(toast.success).toHaveBeenCalledWith('Copied!');
  });

  it('copies a body that is not JSON unchanged', async () => {
    const { user } = setup({ response: { ...json(undefined), rawBody: 'a  b' } });
    await user.click(screen.getByTitle('Copy'));
    expect(await navigator.clipboard.readText()).toBe('a  b');
  });

  it('reports a refused clipboard', async () => {
    const { user } = setup({ response: json({}) });
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await user.click(screen.getByTitle('Copy'));
    expect(toast.error).toHaveBeenCalledWith('Failed to copy');
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('downloads the original body under the name of its side', async () => {
    let blob: Blob | undefined;
    URL.createObjectURL = (value) => {
      blob = value as Blob;
      return 'blob:body';
    };
    URL.revokeObjectURL = vi.fn();
    let name = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      name = this.download;
    });
    const { user } = setup({ side: 'B', response: json({ a: '값' }) });
    await user.click(screen.getByTitle('Download JSON'));
    expect(name).toBe('response-b.json');
    const reader = new FileReader();
    reader.readAsText(blob!);
    await waitFor(() => expect(reader.result).toBe('{"a":"값"}'));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:body');
  });

  it('downloads nothing when the request failed', async () => {
    const create = (URL.createObjectURL = vi.fn(() => 'blob:x'));
    const { user } = setup({ response: failed() });
    await user.click(screen.getByTitle('Download JSON'));
    expect(create).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });
});
