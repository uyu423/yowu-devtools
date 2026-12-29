import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildToolStateKey } from '@/lib/storageKeys';
import { stubDirectWorker } from '@/test/directWorker';
import { readStoredTool } from '@/test/leavePage';
import { renderApp } from '@/test/renderApp';
import { sqlTool } from '.';
import { processSql } from './process';

vi.mock('@uiw/react-codemirror', () => ({
  default: (props: {
    value: string;
    onChange: (value: string) => void;
    editable: boolean;
    placeholder?: string;
  }) => (
    <textarea
      aria-label={props.editable ? props.placeholder : 'output'}
      value={props.value}
      readOnly={!props.editable}
      onChange={(event) => props.onChange(event.target.value)}
    />
  ),
}));

const output = () => screen.getByLabelText<HTMLTextAreaElement>('output').value;
const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });
const alert = () => screen.getByRole('alert');
/** Texts of the list below the result */
const issues = () =>
  screen.queryAllByRole('listitem').map((item) => item.textContent);

/** Opens the tool with a saved state, which it processes without a pause */
function open(state: object, path?: string) {
  localStorage.setItem(
    buildToolStateKey('sql'),
    JSON.stringify({ state, updatedAt: 0 })
  );
  return renderApp(<sqlTool.Component />, path);
}

const LOG = [
  '==>  Preparing: select ?',
  '==> Parameters: 1(Long)',
  '==>  Preparing: select ?, ?',
  '==> Parameters: a(String), b(String), c(String)',
  '==>  Preparing: select ?',
  '==> Parameters: 1(Long), 2(Long)',
].join('\n');

beforeEach(() => stubDirectWorker(processSql));
afterEach(() => vi.useRealTimers());

describe('formatting', () => {
  it('formats after a pause in typing', () => {
    vi.useFakeTimers();
    renderApp(<sqlTool.Component />);
    const field = screen.getByLabelText('SELECT * FROM users WHERE id = #{id}');
    fireEvent.change(field, { target: { value: 'select #{id}' } });
    act(() => void vi.advanceTimersByTime(200));
    expect(output()).toBe('');
    act(() => void vi.advanceTimersByTime(100));
    expect(output()).toBe('SELECT\n  #{id}');
    expect(button('Copy').disabled).toBe(false);

    // The old result must not be copied for the new input
    fireEvent.change(field, { target: { value: 'select 2' } });
    expect(button('Copy').disabled).toBe(true);
    expect(button('Download').disabled).toBe(true);
  });

  it('applies the options', async () => {
    const { user } = open({ source: 'select a' });
    const choose = async (from: string, to: string) => {
      await user.click(button(from));
      await user.click(screen.getByRole('option', { name: to }));
    };
    await choose('Keywords UPPERCASE', 'lowercase');
    await choose('Indent 2 spaces', '4 spaces');
    await waitFor(() => expect(output()).toBe('select\n    a'));
    await choose('Database MySQL','Oracle (PL/SQL)');
    await waitFor(() =>
      expect(
        readStoredTool('sql').state
      ).toMatchObject({ dialect: 'oracle', indent: '4', keywordCase: 'lower' })
    );
  });

  it('minifies and hides options without an effect', async () => {
    const { user } = open({ source: 'select a,\n  b -- c' });
    expect(screen.getByText('Keywords')).toBeTruthy();
    await user.click(button('Minify'));
    await waitFor(() => expect(output()).toBe('select a,b'));
    expect(screen.queryByText('Keywords')).toBeNull();
  });

  it('explains why there is no result', () => {
    open({ source: "select 1,\n'a" });
    expect(alert().textContent).toContain('The SQL could not be processed');
    expect(alert().textContent).toContain('Line 2: A quote or comment is not');
    expect(output()).toBe('');
    expect(button('Copy').disabled).toBe(true);
  });

  it('offers to restore a log', async () => {
    const { user } = open({ source: '==>  Preparing: select 1' });
    expect(alert().textContent).toContain('This is a MyBatis log');
    const [mode, offer] = screen.getAllByRole('button', {
      name: 'Restore from log',
    });
    expect(mode.getAttribute('aria-pressed')).toBe('false');
    await user.click(offer);
    expect(mode.getAttribute('aria-pressed')).toBe('true');
    await waitFor(() => expect(output()).toBe('SELECT\n  1'));
    expect(offer.isConnected).toBe(false);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows nothing for blank input', () => {
    open({ source: ' \n' });
    expect(output()).toBe('');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('restoring', () => {
  it('marks statements in the result and lists what to check', () => {
    open({ mode: 'restore', source: LOG, isPretty: false });
    const ambiguous =
      'The values can be read in more than one way, because a value may contain a comma or a type itself. Check each value.';
    const mismatch = 'Parameters in the statement: 1. Values: 2.';
    expect(output()).toBe(
      [
        'select 1;',
        '',
        `-- ${ambiguous}`,
        "select 'a', 'b(String), c';",
        '',
        `-- ${mismatch}`,
      ].join('\n')
    );
    expect(issues()).toEqual([
      `Statement 2 (line 3): ${ambiguous}`,
      `Statement 3 (line 5): ${mismatch}`,
    ]);
    // Announced, but not as an error that prevents a result
    const list = screen.getByRole('list');
    expect(list.closest('[aria-live="polite"]')).not.toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says that the result is only for debugging', () => {
    open({ mode: 'restore' });
    expect(screen.getByText(/not a safe way to build queries/)).toBeTruthy();
  });

  it('formats restored statements, but keeps those that it cannot format', async () => {
    const { user } = open({
      mode: 'restore',
      source: 'select (? from t',
      parameters: "it's(String)",
    });
    expect(output()).toBe("select ('it''s' from t");
    expect(issues()).toEqual([expect.stringContaining('Could not be formatted')]);
    await user.click(screen.getByRole('checkbox', { name: 'Format the result' }));
    await waitFor(() => expect(issues()).toEqual([]));
    expect(screen.queryByText('Indent')).toBeNull();
  });

  it('takes separate parameters', async () => {
    open({ mode: 'restore', source: 'select ?' });
    expect(issues()).toEqual([
      expect.stringContaining('Parameters without a value: 1'),
    ]);
    fireEvent.change(screen.getByLabelText('1(Long), kim(String), null'), {
      target: { value: 'null' },
    });
    await waitFor(() => expect(output()).toBe('SELECT\n  NULL'));
  });

  it('shortens a long list', () => {
    const source = '==>  Preparing: select ?\n'.repeat(23);
    open({ mode: 'restore', source });
    expect(issues()).toHaveLength(20);
    expect(screen.getByText('And 3 more')).toBeTruthy();
  });

  it('puts a semicolon after a comment on a new line', () => {
    const source = '==>  Preparing: select 1 -- x\n==>  Preparing: select 2;';
    open({ mode: 'restore', source, isPretty: false });
    expect(output()).toBe('select 1 -- x\n;\n\nselect 2;');
  });
});

it('opens a file and copies the result', async () => {
  const { container, user } = renderApp(<sqlTool.Component />);
  const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  const file = new File([''], 'a.sql');
  file.text = () => Promise.resolve('select 1');
  await user.upload(input, file);
  await waitFor(() => expect(output()).toBe('SELECT\n  1'));
  await waitFor(() => expect(button('Copy').disabled).toBe(false));
  await user.click(button('Copy'));
  expect(await navigator.clipboard.readText()).toBe('SELECT\n  1');
});

it('takes a file dropped on the input', async () => {
  const { container } = renderApp(<sqlTool.Component />);
  const file = new File([''], 'a.sql');
  file.text = () => Promise.resolve('select 2');
  fireEvent.drop(container.querySelector('textarea, .cm-content')!, {
    dataTransfer: { types: ['Files'], files: [file] },
  });
  await waitFor(() => expect(output()).toBe('SELECT\n  2'));
});

it('shows progress and a crash of the worker', () => {
  const worker = Object.assign(new EventTarget(), {
    postMessage() {},
    terminate() {},
  });
  vi.stubGlobal('Worker', vi.fn(function () {
    return worker;
  }));
  open({ source: 'select 1' }, '/ko-KR/sql/');
  expect(screen.getByRole('status').textContent).toBe('처리 중...');
  act(() => void worker.dispatchEvent(new ErrorEvent('error')));
  expect(screen.getByRole('status').textContent).toBe('');
  expect(alert().textContent).toContain('SQL을 처리하지 못했습니다');
  expect(alert().textContent).toContain('예기치 않게 중단');
});
