import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildToolStateKey } from '@/lib/storageKeys';
import { readStoredTool } from '@/test/leavePage';
import { renderApp } from '@/test/renderApp';
import { diffTool } from '.';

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
    buildToolStateKey('diff'),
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

function open(left: string, right: string, options: object = {}) {
  seed({ left, right, ...options });
  return renderApp(<diffTool.Component />, '/diff/');
}

const lines = (...text: string[]) => text.join('\n');
const numbered = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `line ${from + i}`);

/** Hunk view rows as [left number, right number, sign, content] */
const hunkRows = () =>
  Array.from(document.querySelectorAll('.select-none.text-right:first-child'))
    .map((cell) => cell.parentElement!)
    .map((row) => Array.from(row.children, (cell) => cell.textContent));
/** For replaced lines: the order of the old and the new line is not part of the check */
const inAnyOrder = (rows: (string | null)[][]) =>
  rows.map((row) => row.join('|')).sort();
const hunkHeaders = () =>
  screen.queryAllByText(/^@@ /).map((node) => node.textContent);
const button = (name: string | RegExp) =>
  screen.getByRole<HTMLButtonElement>('button', { name });
const option = (name: RegExp) => screen.getByRole('checkbox', { name });
const identical = () => screen.queryByText('Both inputs are identical.');

beforeEach(() => {
  FakeWorker.all = [];
  vi.spyOn(toast, 'success');
});

describe('hunk view', () => {
  it('shows changed lines with their numbers', () => {
    open(lines('a', 'b', 'c'), lines('a', 'B', 'c', 'd'));
    expect(inAnyOrder(hunkRows())).toEqual(
      inAnyOrder([
        ['1', '1', ' ', 'a'],
        ['2', '', '-', 'b'],
        ['', '2', '+', 'B'],
        ['3', '3', ' ', 'c'],
        ['', '4', '+', 'd'],
      ])
    );
    expect(hunkHeaders()).toEqual(['@@ -1,3 +1,4 @@']);
    expect(screen.getByText('+2 lines')).toBeTruthy();
    expect(screen.getByText('-1 lines')).toBeTruthy();
  });

  it('shows lines removed at the start and an empty line', () => {
    open(lines('gone', 'same'), lines('same', '', 'end'));
    expect(hunkRows()).toEqual([
      ['1', '', '-', 'gone'],
      ['2', '1', ' ', 'same'],
      ['', '2', '+', ' '],
      ['', '3', '+', 'end'],
    ]);
  });

  it('separates distant changes and hides the lines between them', async () => {
    const left = numbered(1, 30);
    const right = [...left];
    right[9] = 'changed 10';
    right[24] = 'changed 25';
    const { user } = open(lines(...left), lines(...right));
    // Three lines of context around lines 10 and 25, as "diff -u" prints
    expect(hunkHeaders()).toEqual([
      '@@ -7,7 +7,7 @@',
      '@@ -22,7 +22,7 @@',
    ]);
    const gaps = screen.getAllByRole('button', { name: /^Expand/ });
    expect(gaps.map((gap) => gap.textContent)).toEqual([
      'Expand 6 hidden lines',
      'Expand 8 hidden lines',
      'Expand 2 hidden lines',
    ]);
    expect(screen.queryByText('line 14')).toBeNull();

    await user.click(gaps[1]);
    const oldSide = hunkRows().filter((row) => row[0]);
    expect(oldSide.map((row) => row[3])).toEqual(numbered(7, 28));
    const newSide = hunkRows().filter((row) => row[1]);
    expect(newSide.map((row) => row[3])).toEqual(right.slice(6, 28));
    await user.click(button('Collapse'));
    expect(screen.queryByText('line 14')).toBeNull();

    await user.click(button('Expand 6 hidden lines'));
    expect(hunkRows()[0]).toEqual([' 1', ' 1', ' ', 'line 1']);
    await user.click(button('Expand 2 hidden lines'));
    expect(hunkRows().at(-1)).toEqual(['30', '30', ' ', 'line 30']);
  });

  it('counts inserted and removed lines in the next hunk header', () => {
    const middle = numbered(1, 10);
    open(
      lines('x', ...middle, 'old'),
      lines('p', 'q', 'r', ...middle, 'new'),
      { contextLines: 1 }
    );
    expect(hunkHeaders()).toEqual(['@@ -1,2 +1,4 @@', '@@ -11,2 +13,2 @@']);
  });

  it('joins hunks when the context grows', async () => {
    const left = numbered(1, 12);
    const right = [...left];
    right[1] = 'x';
    right[8] = 'y';
    const { user } = open(lines(...left), lines(...right), { contextLines: 1 });
    expect(hunkHeaders()).toHaveLength(2);
    await user.click(button('Context 1'));
    await user.click(screen.getByRole('option', { name: '3' }));
    expect(hunkHeaders()).toEqual(['@@ -1,12 +1,12 @@']);
  });
});

describe('order and counting', () => {
  it.each([
    ['one line', 'old', 'new', ['-old', '+new']],
    [
      'several lines',
      lines('a', 'b', 'c', 'z'),
      lines('x', 'y', 'z'),
      ['-a', '-b', '-c', '+x', '+y', ' z'],
    ],
    [
      'two places',
      lines('a', 'same', 'b'),
      lines('A', 'same', 'B'),
      ['-a', '+A', ' same', '-b', '+B'],
    ],
  ])('shows removed lines before added ones for %s', (_name, left, right, rows) => {
    open(left, right);
    expect(hunkRows().map((row) => `${row[2]}${row[3]}`)).toEqual(rows);
  });

  it.each([
    ['', 'a', '+1 lines', '-0 lines', '@@ -0,0 +1,1 @@'],
    ['', 'a\nb\n', '+2 lines', '-0 lines', '@@ -0,0 +1,2 @@'],
    ['a\nb', '', '+0 lines', '-2 lines', '@@ -1,2 +0,0 @@'],
    ['', '\n', '+1 lines', '-0 lines', '@@ -0,0 +1,1 @@'],
  ])('counts lines from %j to %j', (left, right, added, removed, header) => {
    open(left, right);
    expect(screen.getByText(added)).toBeTruthy();
    expect(screen.getByText(removed)).toBeTruthy();
    expect(hunkHeaders()).toEqual([header]);
  });
});

describe('identical texts', () => {
  it.each([
    ['empty', '', ''],
    ['equal', 'same\ntext', 'same\ntext'],
  ])('says so for %s texts and offers no export', (_name, left, right) => {
    open(left, right);
    expect(identical()).toBeTruthy();
    expect(screen.getByText('+0 lines')).toBeTruthy();
    expect(button('Download Unified').disabled).toBe(true);
    expect(screen.getByTitle<HTMLButtonElement>('Copy').disabled).toBe(true);
  });
});

describe('ignore options', () => {
  it('treats letter case as equal only when asked', async () => {
    const { user } = open('Hello World', 'hello world');
    expect(identical()).toBeNull();
    await user.click(option(/Ignore Case/));
    await waitFor(() => expect(identical()).toBeTruthy());
    expect(screen.getByText('+0 lines')).toBeTruthy();
    expect(screen.getByText('-0 lines')).toBeTruthy();
  });

  it('treats white space as equal only when asked', async () => {
    const { user } = open('a  b\n\tc', 'a b\nc');
    expect(identical()).toBeNull();
    await user.click(option(/Ignore Whitespace/));
    await waitFor(() => expect(identical()).toBeTruthy());
    expect(screen.getByText('+0 lines')).toBeTruthy();
  });

  it('still reports real changes and shows the original text', () => {
    open(lines('KEEP', 'Old  value'), lines('keep', 'New value'), {
      ignoreCase: true,
      ignoreWhitespace: true,
    });
    expect(inAnyOrder(hunkRows())).toEqual(
      inAnyOrder([
        ['1', '1', ' ', 'KEEP'],
        ['2', '', '-', 'Old  value'],
        ['', '2', '+', 'New value'],
      ])
    );
  });

  it('does not hide a case change when only white space is ignored', () => {
    open('Word', 'word', { ignoreWhitespace: true, view: 'unified' });
    expect(identical()).toBeNull();
    expect(screen.getByText('+1 chars')).toBeTruthy();
  });
});

describe('ignore options give one answer', () => {
  const both = { ignoreWhitespace: true, ignoreCase: true };

  it.each([
    ['swapped letter case', 'aA', 'Aa', { ignoreCase: true }],
    ['white space inside a word', 'a b', 'ab', { ignoreWhitespace: true }],
    ['indentation and line ends', ' a\r\n\tb ', 'a\nb', { ignoreWhitespace: true }],
    ['blanks against nothing', '  ', '', { ignoreWhitespace: true }],
    ['both at once', 'x = Y;', 'X=y;', both],
  ])('calls %s identical in every view', async (_name, left, right, options) => {
    const { user } = open(left, right, options);
    expect(identical()).toBeTruthy();
    expect(screen.getByText('+0 lines')).toBeTruthy();
    expect(screen.getByText('-0 lines')).toBeTruthy();
    expect(button('Download Unified').disabled).toBe(true);
    for (const view of ['Split View', 'Unified View']) {
      await user.click(button(view));
      expect(identical()).toBeTruthy();
      expect(screen.getByText('+0 chars')).toBeTruthy();
      expect(screen.getByText('-0 chars')).toBeTruthy();
    }
  });

  it('reports a different line structure in every view', async () => {
    const { user } = open('a b', 'a\nb', { ignoreWhitespace: true });
    expect(identical()).toBeNull();
    expect(screen.getByText('+2 lines')).toBeTruthy();
    await user.click(button('Split View'));
    expect(identical()).toBeNull();
    expect(screen.getByText('+1 chars')).toBeTruthy();
  });

  it('keeps the original text of each side in the split view', () => {
    open('Say  HELLO  now', 'say hello later', { ...both, view: 'split' });
    const panes = Array.from(document.querySelectorAll('pre'));
    expect(panes.map((pre) => pre.textContent)).toEqual([
      'Say  HELLO  now',
      'say hello later',
    ]);
    const marked = (pre: Element) =>
      Array.from(pre.querySelectorAll('[class*="bg-"]'), (n) => n.textContent);
    expect(marked(panes[0])).toEqual(['now']);
    expect(marked(panes[1])).toEqual(['later']);
  });
});

describe('character views', () => {
  it('marks removed text on the left and added text on the right', async () => {
    const { user } = open('cat', 'cart');
    await user.click(button('Split View'));
    const [left, right] = Array.from(
      document.querySelectorAll('pre'),
      (pre) => pre.textContent
    );
    expect([left, right]).toEqual(['cat', 'cart']);
    expect(screen.getByText('r').className).toContain('bg-success-surface');
    expect(screen.getByText('+1 chars')).toBeTruthy();
    expect(screen.getByText('-0 chars')).toBeTruthy();
    expect(screen.queryByText('Context')).toBeNull();
  });

  it('puts removed text before added text in the unified view', async () => {
    const { user } = open('one 1 end', 'one 2 end');
    await user.click(button('Unified View'));
    expect(document.querySelector('pre')!.textContent).toBe(
      'one - 1+ 2 end'
    );
    expect(screen.getByText(/^- 1$/).className).toContain('line-through');
    expect(screen.getByText('-1 chars')).toBeTruthy();
  });

  it('strikes removed text in the split view', () => {
    open('abc', 'ab', { view: 'split' });
    expect(screen.getByText('c').className).toContain('bg-danger-surface');
    expect(document.querySelectorAll('pre')[1].textContent).toBe('ab');
  });
});

describe('input and export', () => {
  const editors = () =>
    screen
      .getAllByRole<HTMLTextAreaElement>('textbox')
      .filter((node) => node.tagName === 'TEXTAREA');

  it('compares typed text and keeps it', async () => {
    renderApp(<diffTool.Component />);
    fireEvent.change(editors()[0], { target: { value: 'left' } });
    fireEvent.change(editors()[1], { target: { value: 'right' } });
    await waitFor(() =>
      expect(inAnyOrder(hunkRows())).toEqual(
        inAnyOrder([
          ['1', '', '-', 'left'],
          ['', '1', '+', 'right'],
        ])
      )
    );
    expect(
      readStoredTool('diff').state
    ).toMatchObject({ left: 'left', right: 'right' });
  });

  it('loads a file into each side', async () => {
    const { user } = renderApp(<diffTool.Component />);
    const inputs = document.querySelectorAll<HTMLInputElement>(
      'input[type="file"]'
    );
    for (const [index, content] of ['old', 'new'].entries()) {
      const file = new File([], `${content}.txt`, { type: 'text/plain' });
      file.text = async () => content;
      await user.upload(inputs[index], file);
      await waitFor(() => expect(editors()[index].value).toBe(content));
    }
    await waitFor(() => expect(hunkRows()).toHaveLength(2));
  });

  it('copies and downloads the same export with removed and added text', async () => {
    const files = captureDownloads();
    const { user } = open('one 1', 'one 2');
    await user.click(screen.getByTitle('Copy'));
    const copied = await navigator.clipboard.readText();
    expect(copied).toContain('-one 1');
    expect(copied).toContain('+one 2');
    expect(toast.success).toHaveBeenCalledWith('Unified diff output copied.');
    await user.click(button('Download Unified'));
    expect(files[0].name).toBe('diff.txt');
    expect(await files[0].text).toBe(copied);
  });

  it('exports a unified diff', async () => {
    const { user } = open('a\nb\nc\n', 'a\nB\nc');
    await user.click(screen.getByTitle('Copy'));
    // As printed by "diff -u", apart from the file names
    expect(await navigator.clipboard.readText()).toBe(
      lines(
        '--- a/text.txt',
        '+++ b/text.txt',
        '@@ -1,3 +1,3 @@',
        ' a',
        '-b',
        '-c',
        '+B',
        '+c',
        '\\ No newline at end of file',
        ''
      )
    );
  });

  it('clears both sides on reset', async () => {
    const { user } = open('a', 'b');
    await user.click(screen.getByTitle('Reset Tool'));
    expect(editors().map((node) => node.value)).toEqual(['', '']);
    await waitFor(() => expect(identical()).toBeTruthy());
  });
});

describe('large texts', () => {
  const large = 'x'.repeat(500_001);
  // More than 10,000 lines go to the worker as well
  const manyLines = '\n'.repeat(10_001);

  it('leaves the character diff to the worker', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    open(large, 'small', { view: 'unified', ignoreCase: true });
    expect(screen.getByText('Calculating diff for large text...')).toBeTruthy();
    expect(identical()).toBeNull();
    const worker = FakeWorker.all.at(-1)!;
    expect(worker.requests).toHaveLength(1);
    expect(worker.requests.at(-1)).toMatchObject({
      left: large,
      right: 'small',
      ignoreCase: true,
      ignoreWhitespace: false,
    });
    worker.answer({
      success: true,
      diffs: [
        [-1, 'big'],
        [1, 'small'],
      ],
    });
    expect(screen.queryByText('Calculating diff for large text...')).toBeNull();
    expect(document.querySelector('pre')!.textContent).toBe('- big+ small');
    expect(screen.getByText('+5 chars')).toBeTruthy();
    expect(screen.getByText('-3 chars')).toBeTruthy();
  });

  it('says that the comparison failed instead of calling texts identical', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const { user } = open(`x${manyLines}old`, `x${manyLines}new`, {
      view: 'split',
    });
    FakeWorker.all.at(-1)!.answer({ success: false, error: 'out of memory' });
    expect(identical()).toBeNull();
    expect(screen.getByText('Could not compare the texts')).toBeTruthy();
    expect(screen.getByText('out of memory')).toBeTruthy();
    expect(screen.queryByText('+0 chars')).toBeNull();
    // Lines are compared without the worker
    await user.click(button('Hunk View'));
    expect(identical()).toBeNull();
    expect(
      hunkRows().map((row) => `${row[2]}${row[3]}`).filter((row) => /^[-+]/.test(row))
    ).toEqual(['-old', '+new']);
    expect(screen.queryByText('Could not compare the texts')).toBeNull();
  });

  it('explains a crashed worker in the language of the page', () => {
    vi.stubGlobal('Worker', FakeWorker);
    seed({ left: `x${manyLines}old`, right: `x${manyLines}new`, view: 'split' });
    renderApp(<diffTool.Component />, '/ko-KR/diff/');
    act(() => void FakeWorker.all.at(-1)!.dispatchEvent(new ErrorEvent('error')));
    expect(
      screen.getByText('백그라운드 처리가 예기치 않게 중단되었습니다. 다시 시도해 주세요.')
    ).toBeTruthy();
  });

  it('applies the ignore options to the answer of the worker', () => {
    vi.stubGlobal('Worker', FakeWorker);
    const left = `A b${manyLines}one`;
    const right = `a  B${manyLines}two`;
    open(left, right, {
      view: 'split',
      ignoreCase: true,
      ignoreWhitespace: true,
    });
    const worker = FakeWorker.all.at(-1)!;
    expect(worker.requests.at(-1)).toMatchObject({
      left: `ab${manyLines}one`,
      right: `ab${manyLines}two`,
    });
    worker.answer({
      success: true,
      diffs: [
        [0, `ab${manyLines}`],
        [-1, 'one'],
        [1, 'two'],
      ],
    });
    const panes = Array.from(document.querySelectorAll('pre'));
    expect(panes[0].textContent).toBe(left);
    expect(panes[1].textContent).toBe(right);
    expect(screen.getByText('one').className).toContain('bg-danger-surface');
  });
});
