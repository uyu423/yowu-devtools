import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeSharePayload } from '@/lib/shareUrl';
import { STORAGE_KEYS, buildToolStateKey } from '@/lib/storageKeys';
import { readStoredTool } from '@/test/leavePage';
import { renderApp } from '@/test/renderApp';
import { jsonTool } from '.';

vi.mock('@uiw/react-codemirror', () => ({
  default: (props: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    editable?: boolean;
  }) => (
    <textarea
      value={props.value}
      placeholder={props.placeholder}
      readOnly={props.editable === false}
      onChange={(event) => props.onChange(event.target.value)}
    />
  ),
}));

function seed(state: object) {
  localStorage.setItem(
    buildToolStateKey('json'),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

/** Collects what the download buttons would save */
function captureDownloads() {
  const files: { name: string; type: string; text: Promise<string> }[] = [];
  let blob: Blob;
  vi.stubGlobal(
    'URL',
    Object.assign(URL, {
      createObjectURL: (value: Blob) => {
        blob = value;
        return 'blob:test';
      },
      revokeObjectURL: () => {},
    })
  );
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    const reader = new FileReader();
    const text = new Promise<string>((done) => {
      reader.onload = () => done(reader.result as string);
    });
    reader.readAsText(blob);
    files.push({ name: this.download, type: blob.type, text });
  });
  return files;
}

/** jsdom has no Worker: records requests and lets the test answer them */
class FakeWorker extends EventTarget {
  static all: FakeWorker[] = [];
  requests: Record<string, unknown>[] = [];
  terminated = false;
  constructor() {
    super();
    FakeWorker.all.push(this);
  }
  postMessage(request: Record<string, unknown>) {
    this.requests.push(request);
  }
  terminate() {
    this.terminated = true;
  }
  answer(data: object) {
    const { requestId } = this.requests.at(-1)!;
    act(() => {
      this.dispatchEvent(
        new MessageEvent('message', { data: { requestId, ...data } })
      );
    });
  }
}

function open(state: object) {
  seed(state);
  return renderApp(<jsonTool.Component />, '/json/');
}
const editor = () =>
  screen.getByPlaceholderText<HTMLTextAreaElement>('{"key": "value"}');
const output = () => document.querySelector('pre')?.textContent ?? null;
const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });

beforeEach(() => {
  FakeWorker.all = [];
  vi.spyOn(toast, 'success');
});

describe('formatting', () => {
  it('asks for JSON when the input is empty', () => {
    open({ input: '  ' });
    expect(
      screen.getByText('Paste JSON into the input to see the result.')
    ).toBeTruthy();
    expect(button('Download Pretty').disabled).toBe(true);
  });

  it('pretty prints with two or four spaces', async () => {
    const { user } = open({ input: '{"b":[1,{"c":null}],"a":"é"}', viewMode: 'pretty' });
    expect(output()).toBe(
      [
        '{',
        '  "b": [',
        '    1,',
        '    {',
        '      "c": null',
        '    }',
        '  ],',
        '  "a": "é"',
        '}',
      ].join('\n')
    );
    await user.click(button('Indent 2 spaces'));
    await user.click(screen.getByRole('option', { name: '4 spaces' }));
    expect(output()).toContain('\n    "b": [\n        1,');
  });

  it('minifies without changing the content', () => {
    open({ input: '{ "a" : [ 1 , 2 ],\n "b" : "x  y" }', viewMode: 'minified' });
    expect(output()).toBe('{"a":[1,2],"b":"x  y"}');
  });

  it.each(['0', 'false', 'null', '""'])(
    'accepts the document %s in every view',
    async (input) => {
      const { user } = open({ input });
      const tree = document.querySelector('.json-tree-view');
      expect(tree?.textContent).toBe(input);
      expect(screen.queryByText('JSON parsing failed')).toBeNull();
      expect(button('Download Pretty').disabled).toBe(false);
      await user.click(screen.getByTitle('Copy JSON'));
      expect(await navigator.clipboard.readText()).toBe(input);
      await user.click(button('Minified'));
      expect(output()).toBe(input);
      expect(
        screen.getByTitle<HTMLButtonElement>('Copy Minified JSON').disabled
      ).toBe(false);
    }
  );

  it('sorts by code unit, like the worker for large documents', () => {
    const input = '{"b":1,"a_":2,"B":3,"é":4,"a":5,"_":6,"Z":7}';
    open({ input, viewMode: 'minified', sortKeys: true });
    expect(output()).toBe('{"B":3,"Z":7,"_":6,"a":5,"a_":2,"b":1,"é":4}');
  });

  it('keeps a key named __proto__ when sorting', () => {
    open({
      input: '{"b":1,"__proto__":{"y":1,"x":2}}',
      viewMode: 'minified',
      sortKeys: true,
    });
    expect(output()).toBe('{"__proto__":{"x":2,"y":1},"b":1}');
  });

  it('sorts the keys of nested objects but keeps the order of arrays', async () => {
    const { user } = open({
      input: '{"b":[{"z":1,"y":2},3,"a"],"a":null}',
      viewMode: 'minified',
    });
    await user.click(screen.getByRole('checkbox', { name: /Sort keys/ }));
    await waitFor(() =>
      expect(output()).toBe('{"a":null,"b":[{"y":2,"z":1},3,"a"]}')
    );
  });

  it('shows markup in values as text', () => {
    open({ input: '["<img src=x> & </pre>"]', viewMode: 'minified' });
    expect(output()).toBe('["<img src=x> & </pre>"]');
    expect(document.querySelector('pre img')).toBeNull();
  });

  it.each(['{"a":1,}', "{'a':1}", '[1, 2', 'undefined'])(
    'reports invalid JSON %j',
    (input) => {
      open({ input });
      expect(screen.getByText('JSON parsing failed')).toBeTruthy();
      expect(button('Download Pretty').disabled).toBe(true);
      expect(button('Download Minified').disabled).toBe(true);
      expect(screen.queryByText('Tree View')).toBeNull();
    }
  );

  it('formats after typing stops and recovers from an error', async () => {
    renderApp(<jsonTool.Component />);
    fireEvent.change(editor(), { target: { value: '{"typed":' } });
    expect(await screen.findByText('JSON parsing failed')).toBeTruthy();
    fireEvent.change(editor(), { target: { value: '{"typed":true}' } });
    expect(await screen.findByText('"typed"')).toBeTruthy();
    expect(screen.queryByText('JSON parsing failed')).toBeNull();
  });
});

describe('numbers that JavaScript would change', () => {
  const input = '{"id":9007199254740993,"max":1e400}';
  const pretty = '{\n  "id": 9007199254740993,\n  "max": 1e400\n}';

  it('keeps them in every view, in copies and in downloads', async () => {
    const files = captureDownloads();
    const { user } = open({ input, search: '40993' });
    expect(document.querySelector('.json-tree-view')?.textContent).toBe(
      '▾{"id":9007199254740993,"max":1e400}'
    );
    await user.click(screen.getByTitle('Copy JSON'));
    expect(await navigator.clipboard.readText()).toBe(pretty);
    await user.click(button('Pretty'));
    expect(output()).toBe(pretty);
    expect(document.querySelector('mark')?.textContent).toBe('40993');
    await user.click(button('Minified'));
    expect(output()).toBe(input);
    await user.click(screen.getByTitle('Copy Minified JSON'));
    expect(await navigator.clipboard.readText()).toBe(input);
    await user.click(button('Download Pretty'));
    await user.click(button('Download Minified'));
    expect(await Promise.all(files.map(({ text }) => text))).toEqual([pretty, input]);
  });

  it('shows them in the tree when the answer comes from the worker', () => {
    vi.stubGlobal('Worker', FakeWorker);
    open({ input: `${'\n'.repeat(10_001)}[1e400]` });
    FakeWorker.all.at(-1)!.answer({
      success: true,
      formatted: '[\n  1e400\n]',
      minified: '[1e400]',
    });
    expect(document.querySelector('.json-tree-view')?.textContent).toBe('▾[1e400]');
  });
});

describe('search', () => {
  const marks = () =>
    Array.from(document.querySelectorAll('mark'), (node) => node.textContent);

  it('highlights every match without regard to case', async () => {
    const { user } = open({
      input: '{"Name":"name","x":"<name>"}',
      viewMode: 'pretty',
    });
    expect(marks()).toEqual([]);
    await user.type(screen.getByPlaceholderText('Search...'), 'NAME');
    expect(marks()).toEqual(['Name', 'name', 'name']);
    expect(output()).toBe(
      '{\n  "Name": "name",\n  "x": "<name>"\n}'
    );
  });

  it('treats special characters literally', () => {
    open({ input: '["a.b", "axb", "<b>"]', viewMode: 'pretty', search: 'a.b' });
    expect(marks()).toEqual(['a.b']);
  });

  it('works in every view', async () => {
    const { user } = open({ input: '[1]', search: '1' });
    expect(screen.getByText('Tree View')).toBeTruthy();
    expect(marks()).toEqual(['1']);
    await user.click(button('Pretty'));
    expect(output()).toBe('[\n  1\n]');
    expect(marks()).toEqual(['1']);
    await user.click(button('Minified'));
    expect(output()).toBe('[1]');
    expect(marks()).toEqual(['1']);
    expect(screen.getByPlaceholderText<HTMLInputElement>('Search...').value).toBe('1');
  });

  it('finds text in closed nodes and steps through the matches', async () => {
    const { user } = open({
      input: '{"a":{"b":"dog"},"c":["cat","dog"]}',
      expandLevel: 1,
    });
    const status = () =>
      screen.getByRole('search').querySelector('[role=status]')?.textContent;
    const current = () =>
      document.querySelector('mark[data-current]')?.closest('[data-row]')?.textContent;
    expect(status()).toBe('');
    expect(button('Next match').disabled).toBe(true);
    const field = screen.getByRole('textbox', { name: 'Search...' });
    await user.type(field, 'dog');
    expect(status()).toBe('Match 1 of 2');
    expect(current()).toBe('"b":"dog"');
    expect(screen.queryByText('"cat"')).toBeNull();

    await user.keyboard('{Enter}');
    expect(status()).toBe('Match 2 of 2');
    expect(current()).toBe('"dog"');
    expect(screen.getByText('"cat"')).toBeTruthy();
    await user.click(button('Next match'));
    expect(status()).toBe('Match 1 of 2');
    await user.click(button('Previous match'));
    expect(status()).toBe('Match 2 of 2');
    await user.click(field);
    await user.keyboard('{Shift>}{Enter}{/Shift}');
    expect(status()).toBe('Match 1 of 2');

    await user.type(field, 'x{Enter}');
    expect(status()).toBe('No matches. Try a shorter text.');
    expect(button('Previous match').disabled).toBe(true);
  });
});

describe('very large input', () => {
  const notice = /too large to save in your browser/;
  const storedState = () => readStoredTool('json').state;

  it('says that it is not stored, and stores the rest', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const { user } = open({ input: '[1]' });
    expect(screen.queryByText(notice)).toBeNull();
    const input = `["${'x'.repeat(1_000_000)}"]`;
    fireEvent.change(editor(), { target: { value: input } });
    expect(screen.getByText(notice).getAttribute('role')).toBe('status');
    expect(editor().value).toHaveLength(input.length);
    await user.click(button('Pretty'));
    expect(storedState()).toMatchObject({ input: '', viewMode: 'pretty' });

    fireEvent.change(editor(), { target: { value: '[2]' } });
    expect(screen.queryByText(notice)).toBeNull();
    expect(storedState().input).toBe('[2]');
  });

  it('accepts files up to 20 MB', async () => {
    const { user } = renderApp(<jsonTool.Component />);
    const upload = async (size: number, content: string) => {
      const file = new File([], 'data.json');
      Object.defineProperty(file, 'size', { value: size });
      file.text = async () => content;
      await user.upload(
        document.querySelector<HTMLInputElement>('input[type="file"]')!,
        file
      );
    };
    const limit = 20 * 1024 * 1024;
    const error = vi.spyOn(toast, 'error');
    await upload(limit + 1, '["too large"]');
    expect(editor().value).toBe('');
    expect(error).toHaveBeenCalledOnce();
    await upload(limit, '["accepted"]');
    expect(await screen.findByText('"accepted"')).toBeTruthy();
    expect(error).toHaveBeenCalledOnce();
  });
});

describe('tree view', () => {
  const nested = '{"l1":{"l2":{"l3":{"l4":{"l5":{"l6":{"l7":"deep"}}}}}}}';

  it('opens as many levels as the slider allows', () => {
    open({ input: nested, expandLevel: 1 });
    expect(screen.getByText('"l1"')).toBeTruthy();
    expect(screen.queryByText('"l2"')).toBeNull();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '3' } });
    expect(screen.getByText('"l3"')).toBeTruthy();
    expect(screen.queryByText('"l4"')).toBeNull();
  });

  it('opens every level and goes back to six', async () => {
    const { user } = open({ input: nested });
    expect(screen.queryByText('"deep"')).toBeNull();
    await user.click(screen.getByTitle('Expand all levels'));
    expect(screen.getByText('"deep"')).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>('slider').value).toBe('6');
    await user.click(screen.getByTitle('Set to level 6'));
    expect(screen.getByText('"l6"')).toBeTruthy();
    expect(screen.queryByText('"deep"')).toBeNull();
  });

  it('keeps every level open after a reload and in a share link', async () => {
    const first = open({ input: nested });
    await first.user.click(screen.getByTitle('Expand all levels'));
    await first.user.click(screen.getByTitle('Share State'));
    await first.user.click(button('Copy Link'));
    const { hash } = new URL(await navigator.clipboard.readText());
    first.unmount();

    const reloaded = renderApp(<jsonTool.Component />, '/json/');
    expect(screen.getByText('"deep"')).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>('slider').value).toBe('6');
    expect(screen.getByText('∞', { selector: 'span' })).toBeTruthy();
    reloaded.unmount();

    localStorage.clear();
    renderApp(<jsonTool.Component />, `/json/${hash}`);
    expect(screen.getByText('"deep"')).toBeTruthy();
  });

  it('works in the dark theme', () => {
    localStorage.setItem(STORAGE_KEYS.common.theme, 'dark');
    open({ input: '{"a":"b"}' });
    expect(screen.getByText('"b"').className).toContain('text-code-string');
  });

  it.each([
    ['tree', 'Tree View'],
    ['pretty', 'Pretty JSON'],
  ])('hides the input while the %s view is full screen', async (viewMode) => {
    const { user } = open({ input: '{"a":1}', viewMode });
    const hidden = () => editor().closest('.opacity-0') !== null;
    expect(hidden()).toBe(false);
    await user.click(screen.getByTitle('Fullscreen'));
    expect(hidden()).toBe(true);
    await user.click(screen.getByTitle('Exit Fullscreen'));
    expect(hidden()).toBe(false);
  });
});

describe('copying, files and sharing', () => {
  it('copies the format of the current view', async () => {
    const { user } = open({ input: '{"a":1}' });
    await user.click(screen.getByTitle('Copy JSON'));
    expect(await navigator.clipboard.readText()).toBe('{\n  "a": 1\n}');
    await user.click(button('Minified'));
    await user.click(screen.getByTitle('Copy Minified JSON'));
    expect(await navigator.clipboard.readText()).toBe('{"a":1}');
    expect(toast.success).toHaveBeenLastCalledWith('Minified JSON copied.');
    await user.click(button('Pretty'));
    await user.click(screen.getByTitle('Copy Pretty JSON'));
    expect(await navigator.clipboard.readText()).toBe('{\n  "a": 1\n}');
    expect(toast.success).toHaveBeenLastCalledWith('Pretty JSON copied.');
  });

  it('downloads both formats', async () => {
    const files = captureDownloads();
    const { user } = open({ input: '{"a":[1]}', indent: 4 });
    await user.click(button('Download Pretty'));
    await user.click(button('Download Minified'));
    expect(files.map(({ name, type }) => [name, type])).toEqual([
      ['output.json', 'application/json'],
      ['output.min.json', 'application/json'],
    ]);
    expect(await files[0].text).toBe('{\n    "a": [\n        1\n    ]\n}');
    expect(await files[1].text).toBe('{"a":[1]}');
  });

  it('loads a file', async () => {
    const { user } = renderApp(<jsonTool.Component />);
    const file = new File([], 'data.json');
    file.text = async () => '{"from":"file"}';
    await user.upload(
      document.querySelector<HTMLInputElement>('input[type="file"]')!,
      file
    );
    expect(await screen.findByText('"from"')).toBeTruthy();
  });

  it('shares the document but not the search text', async () => {
    const { user } = open({ input: '[1]', viewMode: 'pretty', search: 'find me' });
    await user.click(screen.getByTitle('Share State'));
    await user.click(button('Copy Link'));
    const link = new URL(await navigator.clipboard.readText());
    expect(decodeSharePayload(link.hash.slice(3), 'json')).toEqual({
      input: '[1]',
      indent: 2,
      sortKeys: false,
      viewMode: 'pretty',
      expandLevel: 5,
    });
  });

  it('clears the input on reset', async () => {
    const { user } = open({ input: '[1]' });
    await user.click(screen.getByTitle('Reset Tool'));
    expect(editor().value).toBe('');
  });
});

describe('large documents', () => {
  // More than 10,000 lines go to the worker
  const large = `[${'\n'.repeat(10_001)}1]`;

  it('leaves the work to the worker and shows its answer', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    open({ input: large, viewMode: 'pretty', sortKeys: true, indent: 4 });
    expect(screen.getByText('Processing large JSON data...')).toBeTruthy();
    const worker = FakeWorker.all.at(-1)!;
    expect(worker.requests.at(-1)).toMatchObject({
      input: large,
      indent: 4,
      sortKeys: true,
    });
    expect(output()).toBeNull();
    worker.answer({
      success: true,
      formatted: '[\n    1\n]',
      minified: '[1]',
    });
    expect(screen.queryByText('Processing large JSON data...')).toBeNull();
    expect(output()).toBe('[\n    1\n]');
    expect(button('Download Minified').disabled).toBe(false);
  });

  it('sends each document once and ignores the answer for old settings', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const { user } = open({ input: large, viewMode: 'minified' });
    const [worker] = FakeWorker.all;
    expect(worker.requests).toHaveLength(1);
    const { requestId } = worker.requests[0];
    await user.click(screen.getByRole('checkbox', { name: /Sort keys/ }));
    await waitFor(() => expect(worker.requests).toHaveLength(2));
    worker.answer({ requestId, success: true, formatted: 'old', minified: 'old' });
    expect(screen.getByText('Processing large JSON data...')).toBeTruthy();
    worker.answer({ success: true, formatted: 'new', minified: 'new' });
    expect(output()).toBe('new');
  });

  it('reports what is wrong with a broken large document', () => {
    vi.stubGlobal('Worker', FakeWorker);
    open({ input: large });
    FakeWorker.all
      .at(-1)!
      .answer({ success: false, error: 'Unexpected token at 10003' });
    expect(screen.getByText('JSON parsing failed')).toBeTruthy();
    expect(screen.getByText('Unexpected token at 10003')).toBeTruthy();
    expect(button('Download Pretty').disabled).toBe(true);
  });

  it('explains a crashed worker in the language of the page', () => {
    vi.stubGlobal('Worker', FakeWorker);
    seed({ input: large });
    renderApp(<jsonTool.Component />, '/ko-KR/json/');
    act(() => void FakeWorker.all.at(-1)!.dispatchEvent(new ErrorEvent('error')));
    expect(
      screen.getByText('백그라운드 처리가 예기치 않게 중단되었습니다. 다시 시도해 주세요.')
    ).toBeTruthy();
  });

  it('accepts a large document that is null', () => {
    vi.stubGlobal('Worker', FakeWorker);
    open({ input: `${'\n'.repeat(10_001)}null` });
    FakeWorker.all
      .at(-1)!
      .answer({ success: true, formatted: 'null', minified: 'null' });
    expect(document.querySelector('.json-tree-view')?.textContent).toBe('null');
    expect(button('Download Pretty').disabled).toBe(false);
  });

  it('shows nothing to copy when the worker answers without content', () => {
    vi.stubGlobal('Worker', FakeWorker);
    open({ input: large, viewMode: 'minified' });
    FakeWorker.all.at(-1)!.answer({ success: true });
    expect(output()).toBeNull();
    expect(button('Download Pretty').disabled).toBe(true);
  });

  it('stops the worker when the document becomes small', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    open({ input: large });
    fireEvent.change(editor(), { target: { value: '{"small":1}' } });
    expect(await screen.findByText('"small"')).toBeTruthy();
    expect(FakeWorker.all.every((worker) => worker.terminated)).toBe(true);
  });
});
