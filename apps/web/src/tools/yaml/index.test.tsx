import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { yamlTool } from '.';

vi.mock('@uiw/react-codemirror', () => ({
  default: ({
    value,
    onChange,
    editable,
  }: {
    value: string;
    onChange: (value: string) => void;
    editable: boolean;
  }) => (
    <textarea
      aria-label={editable ? 'source' : 'output'}
      value={value}
      readOnly={!editable}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

const source = () => screen.getByLabelText<HTMLTextAreaElement>('source');
const output = () => screen.getByLabelText<HTMLTextAreaElement>('output');
const type = (value: string) => fireEvent.change(source(), { target: { value } });
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

describe('YAML to JSON', () => {
  it('converts nested data, Unicode and scalar types', () => {
    renderApp(<yamlTool.Component />);
    type('name: 한글 😀\nlist:\n  - 1\n  - true\n  - null\n  - "1"\n');
    expect(output().value).toBe(
      [
        '{',
        '  "name": "한글 😀",',
        '  "list": [',
        '    1,',
        '    true,',
        '    null,',
        '    "1"',
        '  ]',
        '}',
      ].join('\n')
    );
  });

  it('resolves anchors and block strings', () => {
    renderApp(<yamlTool.Component />);
    type('base: &b {x: 1}\ncopy: *b\ntext: |\n  a\n  b\n');
    expect(JSON.parse(output().value)).toEqual({
      base: { x: 1 },
      copy: { x: 1 },
      text: 'a\nb\n',
    });
  });

  it('reports the position of a syntax error and disables the output actions', () => {
    renderApp(<yamlTool.Component />);
    type('ok: 1\nbad: [1, 2\n');
    expect(screen.getByText('Conversion failed')).toBeTruthy();
    expect(screen.getByText(/\(line \d+, col \d+\)/)).toBeTruthy();
    expect(output().value).toBe('');
    expect(button('Switch Direction').disabled).toBe(true);
    expect(button('Copy').disabled).toBe(true);
    expect(button('Download').disabled).toBe(true);

    type('ok: 1');
    expect(screen.queryByText('Conversion failed')).toBeNull();
    expect(output().value).toBe('{\n  "ok": 1\n}');
  });

  it('shows neither output nor an error for blank input', () => {
    renderApp(<yamlTool.Component />);
    type('  \n ');
    expect(output().value).toBe('');
    expect(screen.queryByText('Conversion failed')).toBeNull();
  });
});

describe('JSON to YAML', () => {
  it('quotes strings that would change type and honours the indent', async () => {
    const { user } = renderApp(<yamlTool.Component />);
    type('a: 1');
    await user.click(button('Switch Direction'));
    expect(screen.getByText('JSON Input')).toBeTruthy();
    expect(source().value).toBe('{\n  "a": 1\n}');

    type('{"a":{"b":"true","c":"010","d":true}}');
    expect(output().value).toBe('a:\n  b: "true"\n  c: "010"\n  d: true\n');

    await user.click(screen.getByRole('button', { name: 'Indent 2 spaces' }));
    await user.click(screen.getByRole('option', { name: '4 spaces' }));
    expect(output().value).toBe('a:\n    b: "true"\n    c: "010"\n    d: true\n');
  });

  it('reports invalid JSON', async () => {
    const { user } = renderApp(<yamlTool.Component />);
    type('a: 1');
    await user.click(button('Switch Direction'));
    type("{'a': 1}");
    expect(screen.getByText('Conversion failed')).toBeTruthy();
    expect(output().value).toBe('');
  });

  it('switches back to YAML with the converted text', async () => {
    const { user } = renderApp(<yamlTool.Component />);
    type('a: 1');
    await user.click(button('Switch Direction'));
    await user.click(button('Switch Direction'));
    expect(source().value).toBe('a: 1\n');
    expect(screen.getByText('YAML Input')).toBeTruthy();
  });
});

describe('integers beyond 2^53', () => {
  const yaml = 'id: 9007199254740993\nlist:\n  - -123456789012345678901234567890\n  - 7\n';
  const json = [
    '{',
    '  "id": 9007199254740993,',
    '  "list": [',
    '    -123456789012345678901234567890,',
    '    7',
    '  ]',
    '}',
  ].join('\n');

  it('keeps every digit in both directions', async () => {
    const { user } = renderApp(<yamlTool.Component />);
    type(yaml);
    expect(output().value).toBe(json);
    await user.click(button('Switch Direction'));
    expect(source().value).toBe(json);
    expect(output().value).toBe(yaml);
  });
});

describe('files and clipboard', () => {
  it('copies the converted output', async () => {
    const { user } = renderApp(<yamlTool.Component />);
    type('[a]');
    await user.click(button('Copy'));
    expect(await navigator.clipboard.readText()).toBe('[\n  "a"\n]');
  });

  it('converts an uploaded file', async () => {
    const { container, user } = renderApp(<yamlTool.Component />);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(['k: é'], 'data.yml', { type: 'text/yaml' });
    file.text = () => Promise.resolve('k: é');
    await user.upload(input, file);
    await waitFor(() => expect(source().value).toBe('k: é'));
    expect(output().value).toBe('{\n  "k": "é"\n}');
  });

  it('downloads with the name and type of the target format', async () => {
    const downloads: { name: string; type: string }[] = [];
    let blob: Blob | undefined;
    URL.createObjectURL = vi.fn((value: Blob | MediaSource) => {
      blob = value as Blob;
      return 'blob:yaml';
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      downloads.push({ name: this.download, type: blob!.type });
    });

    const { user } = renderApp(<yamlTool.Component />);
    type('a: 1');
    await user.click(button('Download'));
    await user.click(button('Switch Direction'));
    await user.click(button('Download'));

    expect(downloads).toEqual([
      { name: 'output.json', type: 'application/json' },
      { name: 'output.yaml', type: 'application/x-yaml' },
    ]);
  });
});

describe('large input', () => {
  type Request = { source: string; direction: string; indent: number; requestId: number };

  class FakeWorker extends EventTarget {
    static requests: Request[] = [];
    static latest: FakeWorker;
    constructor() {
      super();
      FakeWorker.latest = this;
    }
    postMessage(request: Request) {
      FakeWorker.requests.push(request);
    }
    terminate() {}
    reply(data: object) {
      act(() => {
        this.dispatchEvent(new MessageEvent('message', { data }));
      });
    }
  }

  const large = '- 1\n'.repeat(10_001);

  beforeEach(() => {
    FakeWorker.requests = [];
    vi.stubGlobal('Worker', FakeWorker);
  });

  it('is converted in a worker while the page shows progress', () => {
    renderApp(<yamlTool.Component />);
    type(large);
    expect(screen.getByText('Converting large file...')).toBeTruthy();
    expect(button('Switch Direction').disabled).toBe(true);

    expect(FakeWorker.requests).toHaveLength(1);
    const request = FakeWorker.requests.at(-1)!;
    expect(request).toMatchObject({ source: large, direction: 'yaml2json', indent: 2 });

    FakeWorker.latest.reply({
      success: true,
      output: '[1, 1]',
      requestId: request.requestId,
    });
    expect(screen.queryByText('Converting large file...')).toBeNull();
    expect(output().value).toBe('[1, 1]');
    expect(button('Switch Direction').disabled).toBe(false);
  });

  it('ignores the answer to an outdated request', () => {
    renderApp(<yamlTool.Component />);
    type(large);
    const outdated = FakeWorker.requests.at(-1)!;
    type(large + '- 2\n');
    const current = FakeWorker.requests.at(-1)!;

    FakeWorker.latest.reply({ success: true, output: 'old', requestId: outdated.requestId });
    expect(screen.getByText('Converting large file...')).toBeTruthy();

    FakeWorker.latest.reply({ success: true, output: 'new', requestId: current.requestId });
    expect(output().value).toBe('new');
  });

  it('shows why the worker could not convert the text', () => {
    renderApp(<yamlTool.Component />);
    type(large);
    FakeWorker.latest.reply({
      success: false,
      error: 'Unexpected end (line 3, col 1)',
      requestId: FakeWorker.requests.at(-1)!.requestId,
    });
    expect(screen.getByText('Conversion failed')).toBeTruthy();
    expect(screen.getByText('Unexpected end (line 3, col 1)')).toBeTruthy();
    expect(output().value).toBe('');

    type(large + '- 2\n');
    expect(screen.queryByText('Conversion failed')).toBeNull();
  });

  it('reports a crashed worker', () => {
    renderApp(<yamlTool.Component />);
    type(large);
    act(() => {
      FakeWorker.latest.dispatchEvent(new ErrorEvent('error', { message: 'out of memory' }));
    });
    expect(screen.getByText('Conversion failed')).toBeTruthy();
    expect(
      screen.getByText('Background processing stopped unexpectedly. Please try again. (out of memory)')
    ).toBeTruthy();
  });

  it('explains a crash and a timeout in the language of the page', () => {
    vi.useFakeTimers();
    renderApp(<yamlTool.Component />, '/ko-KR/yaml/');
    type(large);
    act(() => {
      FakeWorker.latest.dispatchEvent(new ErrorEvent('error'));
    });
    expect(
      screen.getByText('백그라운드 처리가 예기치 않게 중단되었습니다. 다시 시도해 주세요.')
    ).toBeTruthy();
    type(large + '- 2\n');
    act(() => void vi.advanceTimersByTime(10_000));
    expect(
      screen.getByText('처리가 10초를 넘겨 중단했습니다. 입력이 너무 클 수 있습니다.')
    ).toBeTruthy();
  });

  it('reports a conversion that takes longer than ten seconds', () => {
    vi.useFakeTimers();
    renderApp(<yamlTool.Component />);
    type(large);
    act(() => void vi.advanceTimersByTime(9_999));
    expect(screen.queryByText('Conversion failed')).toBeNull();
    act(() => void vi.advanceTimersByTime(1));
    expect(screen.getByText('Conversion failed')).toBeTruthy();
    expect(screen.getByText(/10 seconds/)).toBeTruthy();
  });

  it('goes back to direct conversion when the input becomes small', () => {
    renderApp(<yamlTool.Component />);
    type(large);
    type('a: 1');
    expect(screen.queryByText('Converting large file...')).toBeNull();
    expect(output().value).toBe('{\n  "a": 1\n}');
  });
});
