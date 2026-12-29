import { EditorView } from '@codemirror/view';
import { screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { useState, type ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import type { ResponseError, ResponseSide, ResponseTab } from '../types';
import { compareBodies } from '../utils/comparison';
import { SidePanel } from './SidePanel';

const answer = (rawBody: string | null, overrides: Partial<ResponseSide> = {}): ResponseSide => ({
  ok: true,
  status: 200,
  elapsedMs: 1500,
  sizeBytes: 2048,
  headers: { 'content-type': 'application/json', 'x-id': '7' },
  rawBody,
  method: 'direct',
  ...overrides,
});
const json = (value: unknown) => answer(JSON.stringify(value));
const failed = (error: ResponseError): ResponseSide => ({
  ok: false,
  status: null,
  elapsedMs: 3,
  sizeBytes: null,
  headers: {},
  rawBody: null,
  error,
});

const CURL = "curl \\\n  -X POST \\\n  'https://a.dev/users'";

interface Options extends Partial<ComponentProps<typeof SidePanel>> {
  /** Body of the other side */
  other?: string;
}

function setup({ other, response = null, ...props }: Options = {}, entry = '/') {
  const comparison =
    response && compareBodies(response.rawBody, other ?? response.rawBody);
  function Host() {
    const [tab, setTab] = useState<ResponseTab>('body');
    return (
      <SidePanel
        side="A"
        domain="https://a.dev"
        curl={CURL}
        response={response}
        formatted={comparison?.bodyA}
        isLoading={false}
        activeTab={tab}
        onTabChange={setTab}
        {...props}
      />
    );
  }
  return renderApp(<Host />, entry);
}
const tab = (name: string) => screen.getByRole('tab', { name });
const choose = (name: string) => screen.getByRole('button', { name });
const copyButton = () => screen.getByRole('button', { name: /^Copy/ });
const originalCreate = URL.createObjectURL;
const originalRevoke = URL.revokeObjectURL;

beforeEach(() => {
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});
afterEach(() => {
  URL.createObjectURL = originalCreate;
  URL.revokeObjectURL = originalRevoke;
});

describe('response summary', () => {
  it('waits for a response', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Response A' })).toBeTruthy();
    expect(screen.getByText('https://a.dev')).toBeTruthy();
    expect(screen.getByText('No response yet')).toBeTruthy();
    expect(copyButton()).toHaveProperty('disabled', true);
    expect(screen.queryByRole('button', { name: 'Download JSON' })).toBeNull();
  });

  it('shows that a request is running', () => {
    setup({ isLoading: true });
    expect(screen.getByText('Processing...')).toBeTruthy();
    expect(screen.queryByText('No response yet')).toBeNull();
  });

  it('shows status, time, size and how the request was sent', () => {
    setup({ response: answer('{}', { method: 'extension' }) });
    for (const text of ['200 OK', '1.50s', '2 KB', 'via Extension']) {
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
    const tree = container.querySelector('.json-tree-view')!;
    expect(JSON.parse(tree.textContent!.replaceAll('▾', ''))).toEqual({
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
    const { container } = setup({
      response: json({ same: 'x', user: { name: 'Kim' }, list: [10, 20], flag: false }),
      other: '{"flag":true,"list":[10],"user":{"name":"Lee"},"same":"x"}',
    });
    const marked = [...container.querySelectorAll('[data-marked]')];
    expect(marked.map((row) => row.textContent)).toEqual(['"name":"Kim"', '20', '"flag":false']);
  });

  it('shows and copies large integers exactly in every view', async () => {
    const { user, container } = setup({ response: answer('{"id":9007199254740993}') });
    expect(screen.getByText('9007199254740993')).toBeTruthy();
    await user.click(copyButton());
    expect(await navigator.clipboard.readText()).toBe('{\n  "id": 9007199254740993\n}');
    await user.click(choose('Pretty'));
    expect(container.querySelector('.cm-content')!.textContent).toContain('9007199254740993');
  });

  it('switches between tree and indented JSON', async () => {
    const { user, container } = setup({ response: json({ a: { b: 1 } }) });
    await user.click(choose('Pretty'));
    const lines = [...container.querySelectorAll('.cm-line')].map((l) => l.textContent);
    expect(lines).toEqual(['{', '  "a": {', '    "b": 1', '  }', '}']);
    expect(container.querySelector('.cm-content')!.getAttribute('aria-label')).toBe('Response A');
    await user.click(choose('Tree'));
    expect(screen.getByText('"b"')).toBeTruthy();
  });

  it.each([
    ['light', false],
    ['dark', true],
  ])('shows the indented view in the %s theme of the page', async (theme, isDark) => {
    localStorage.setItem(STORAGE_KEYS.common.theme, theme);
    const { user, container } = setup({ response: json({ a: 1 }) });
    await user.click(choose('Pretty'));
    const view = EditorView.findFromDOM(container.querySelector<HTMLElement>('.cm-editor')!)!;
    expect(view.state.facet(EditorView.darkTheme)).toBe(isDark);
  });

  it('shows a body that is not JSON as text', () => {
    setup({ response: answer('<h1>Hi</h1>') });
    expect(screen.getByText(/Response is not valid JSON/)).toBeTruthy();
    expect(screen.getByText('<h1>Hi</h1>')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tree' })).toBeNull();
  });

  it('shows the text without a judgement if the comparison failed', () => {
    setup({ response: json({ a: 1 }), formatted: undefined });
    expect(screen.getByText('{"a":1}')).toBeTruthy();
    expect(screen.queryByText(/Response is not valid JSON/)).toBeNull();
  });
});

describe('other tabs', () => {
  it('lists response headers', async () => {
    const { user } = setup({ response: json({}) });
    await user.click(tab('Headers'));
    const row = screen.getByRole('row', { name: /x-id/ });
    expect(within(row).getAllByRole('cell').map((c) => c.textContent)).toEqual(['x-id', '7']);
  });

  it('shows the unformatted body and the cURL command', async () => {
    const { user } = setup({ response: json({ a: 1 }) });
    await user.click(tab('Raw'));
    expect(screen.getByText('{"a":1}')).toBeTruthy();
    await user.click(tab('Curl'));
    expect(screen.getByText("'https://a.dev/users'")).toBeTruthy();
  });

  it('says when headers or body are empty', async () => {
    const { user } = setup({ response: answer('', { headers: {} }) });
    expect(screen.getByText('No body')).toBeTruthy();
    await user.click(tab('Headers'));
    expect(screen.getByText('No headers')).toBeTruthy();
    await user.click(tab('Raw'));
    expect(screen.getByText('No body')).toBeTruthy();
  });
});

describe('failed requests', () => {
  it('explains the error and toggles its technical message', async () => {
    const { user } = setup({
      response: failed({ code: 'NETWORK_ERROR', message: 'socket closed' }),
    });
    expect(screen.getByText('Network error')).toBeTruthy();
    expect(screen.queryByText('socket closed')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.getByText('socket closed')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.queryByText('socket closed')).toBeNull();
  });

  it('still shows the cURL command, to try it elsewhere', async () => {
    const { user } = setup({ response: failed({ code: 'CORS_ERROR' }) });
    await user.click(tab('Curl'));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText("'https://a.dev/users'")).toBeTruthy();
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
    setup({ response: failed(error) }, '/ko-KR/');
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('offers no details when there are none', () => {
    setup({ response: failed({ code: 'NETWORK_ERROR' }) });
    expect(screen.getByText('Network error')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Details' })).toBeNull();
  });
});

describe('copy and download', () => {
  it('copies what the current tab shows', async () => {
    const { user } = setup({ response: json({ a: 1 }) });
    const copy = async () => {
      await user.click(copyButton());
      return navigator.clipboard.readText();
    };
    expect(copyButton().getAttribute('aria-label')).toBe('Copy Response A (Body)');
    expect(await copy()).toBe('{\n  "a": 1\n}');
    await user.click(tab('Headers'));
    expect(await copy()).toBe('content-type: application/json\nx-id: 7');
    await user.click(tab('Raw'));
    expect(await copy()).toBe('{"a":1}');
    await user.click(tab('Curl'));
    expect(await copy()).toBe(CURL);
    expect(toast.success).toHaveBeenCalledTimes(4);
  });

  it('copies a body that is not JSON unchanged', async () => {
    const { user } = setup({ response: answer('a  b') });
    await user.click(copyButton());
    expect(await navigator.clipboard.readText()).toBe('a  b');
  });

  it('reports a refused clipboard', async () => {
    const { user } = setup({ response: json({}) });
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await user.click(copyButton());
    expect(toast.error).toHaveBeenCalledOnce();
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
    await user.click(screen.getByRole('button', { name: 'Download JSON' }));
    expect(name).toBe('response-b.json');
    const reader = new FileReader();
    reader.readAsText(blob!);
    await waitFor(() => expect(reader.result).toBe('{"a":"값"}'));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:body');
  });

  it('offers no download when the request failed', () => {
    setup({ response: failed({ code: 'NETWORK_ERROR' }) });
    expect(screen.queryByRole('button', { name: 'Download JSON' })).toBeNull();
  });
});
