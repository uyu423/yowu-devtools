import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeSharePayload } from '@/lib/shareUrl';
import { buildToolStateKey } from '@/lib/storageKeys';
import { stubRegexWorker } from '@/test/regexWorker';
import { renderApp } from '@/test/renderApp';
import { regexTool } from '.';
import { TIME_LIMIT_MS } from './searchClient';

interface Highlight {
  from: number;
  to: number;
  className: string;
}

// Shows the highlighted ranges as <mark> elements, which CodeMirror draws in the browser
vi.mock('@/components/common/EditorPanel', () => ({
  EditorPanel: (props: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    readOnly: boolean;
    highlights?: Highlight[];
    title: string;
    actions?: ReactNode;
  }) => (
    <div>
      <div>
        <span>{props.title}</span>
        {props.actions}
      </div>
      <textarea
        value={props.value}
        placeholder={props.placeholder}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(event.target.value)}
      />
      {props.highlights?.map(({ from, to, className }) => (
        <mark key={from} className={className}>
          {props.value.slice(from, to)}
        </mark>
      ))}
    </div>
  ),
}));

function seed(state: object) {
  localStorage.setItem(
    buildToolStateKey('regex'),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

const NO_FLAGS = { g: false, i: false, m: false, s: false, u: false, y: false };

function open(
  pattern: string,
  flags: string,
  text: string,
  options: object = {}
) {
  const active = Object.fromEntries([...flags].map((flag) => [flag, true]));
  seed({ pattern, text, flags: { ...NO_FLAGS, ...active }, ...options });
  return renderApp(<regexTool.Component />, '/regex/');
}

/** Results as "text@index" */
const matches = () =>
  screen.queryAllByText(/^Match #\d+ at index/).map((info) => {
    const index = /index (\d+)/.exec(info.textContent!)![1];
    return `${info.nextElementSibling!.textContent}@${index}`;
  });
const noMatches = () => screen.queryByText(/^No matches found/);
/** With fake timers; also lets the worker answer */
const wait = (ms: number) =>
  act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const patternInput = () =>
  screen.getByPlaceholderText<HTMLInputElement>(
    'Enter regular expression pattern...'
  );
const textInput = () =>
  screen.getByPlaceholderText<HTMLTextAreaElement>(
    'Enter text to test against the pattern...'
  );
const replaced = () =>
  screen
    .getByText('Replacement Result')
    .parentElement!.parentElement!.querySelector('textarea')!.value;
const isFlagOn = (flag: string) =>
  screen.getByRole('checkbox', { name: flag }).getAttribute('aria-checked') ===
  'true';
const mode = (name: 'First' | 'All') =>
  screen.getByRole<HTMLButtonElement>('button', { name });
const isMode = (name: 'First' | 'All') =>
  mode(name).getAttribute('aria-pressed') === 'true';
/** What the colours of the match and of the first 3 groups look like */
const COLORS: Record<string, string> = {
  'bg-match': 'yellow',
  'bg-mark-1': 'blue',
  'bg-mark-2': 'green',
  'bg-mark-3': 'yellow',
};
const marks = () =>
  Array.from(document.querySelectorAll('mark'), (mark) => [
    mark.textContent,
    COLORS[/bg-\S+/.exec(mark.className)![0]],
  ]);

beforeEach(() => {
  stubRegexWorker();
  vi.spyOn(toast, 'success');
});

describe('flags', () => {
  it.each([
    ['only the first match without g', 'a', '', 'banana', ['a@1']],
    ['every match with g', 'a', 'g', 'banana', ['a@1', 'a@3', 'a@5']],
    ['either letter case with i', 'ab', 'gi', 'AB ab', ['AB@0', 'ab@3']],
    ['every line start with m', '^\\w', 'gm', 'one\ntwo', ['o@0', 't@4']],
    ['the text start without m', '^\\w', 'g', 'one\ntwo', ['o@0']],
    ['line breaks with s', 'a.b', 's', 'a\nb', ['a\nb@0']],
    ['whole code points with u', '^.$', 'u', '😀', ['😀@0']],
    ['adjacent matches with y', 'a', 'gy', 'aaba', ['a@0', 'a@1']],
    ['set operations with v', '[\\p{L}--[a-z]]', 'gv', 'aBcD', ['B@1', 'D@3']],
    ['the same matches with d', 'b', 'd', 'abc', ['b@1']],
    ['positions without text', '^', 'gm', 'a\nb', ['@0', '@2']],
  ])('finds %s', async (_name, pattern, flags, text, expected) => {
    open(pattern, flags, text);
    await waitFor(() => expect(matches()).toEqual(expected));
    expect(screen.getByText(`Matches (${expected.length})`)).toBeTruthy();
  });

  it.each([
    ['a line break without s', 'a.b', '', 'a\nb'],
    ['a surrogate pair as one character without u', '^.$', '', '😀'],
    ['a later position with y', 'a', 'y', 'ba'],
    ['another letter case without i', 'A', '', 'a'],
  ])('does not match %s', async (_name, pattern, flags, text) => {
    open(pattern, flags, text);
    // Not claimed before the search has ended
    expect(noMatches()).toBeNull();
    await waitFor(() => expect(noMatches()).toBeTruthy());
    expect(matches()).toEqual([]);
  });

  it('applies the check boxes', async () => {
    const { user } = open('b.', '', 'B1\nb\n b2');
    await waitFor(() => expect(matches()).toEqual(['b2@6']));
    for (const flag of ['g', 'i']) {
      await user.click(screen.getByLabelText(flag));
    }
    await waitFor(() => expect(matches()).toEqual(['B1@0', 'b2@6']));
    await user.click(screen.getByLabelText('s'));
    await waitFor(() => expect(matches()).toEqual(['B1@0', 'b\n@3', 'b2@6']));
    await user.click(screen.getByLabelText('d'));
    await user.click(screen.getByLabelText('v'));
    expect(
      JSON.parse(localStorage.getItem(buildToolStateKey('regex'))!).state.flags
    ).toEqual({ ...NO_FLAGS, g: true, i: true, s: true, d: true, v: true });
    await waitFor(() => expect(matches()).toHaveLength(3));
  });

  it('hides flags the browser does not know', async () => {
    vi.stubGlobal(
      'RegExp',
      new Proxy(RegExp, {
        construct(target, args: [string, string?]) {
          if (/[dv]/.test(args[1] ?? '')) throw new SyntaxError('flags');
          return new target(...args);
        },
      })
    );
    open('a', 'gdv', 'aa');
    // Only the worker can tell
    await waitFor(() => expect(screen.queryByLabelText('d')).toBeNull());
    expect(screen.queryByLabelText('v')).toBeNull();
    expect(screen.getByLabelText('y')).toBeTruthy();
    await waitFor(() => expect(matches()).toEqual(['a@0', 'a@1']));
  });
});

describe('zero-length matches', () => {
  it.each([
    ['x*', 'g', 'abc'],
    ['a*', 'g', 'baac'],
    ['', 'g', 'ab'],
    ['$', 'gm', 'a\nb'],
    ['\\b', 'g', 'one two'],
    ['(?=b)', 'g', 'abab'],
    ['a*', 'gy', 'aab'],
    ['x*', 'gu', '😀a'],
    ['x*', 'g', '😀a'],
  ])('finds what matchAll finds for /%s/%s in %j', async (pattern, flags, text) => {
    const expected = Array.from(
      text.matchAll(new RegExp(pattern || '(?:)', flags)),
      (match) => `${match[0]}@${match.index}`
    );
    open(pattern || '(?:)', flags, text);
    await waitFor(() => expect(matches()).toEqual(expected));
  });

  it('stops after 1000 matches', async () => {
    open('x*', 'g', 'a'.repeat(1500));
    await waitFor(() => expect(matches()).toHaveLength(1000));
  });

  it('gives the editor no empty highlight, which CodeMirror rejects', async () => {
    const { user } = open('(x*)', 'g', 'axb');
    await waitFor(() => expect(matches()).toEqual(['@0', 'x@1', '@2', '@3']));
    expect(marks()).toEqual([['x', 'yellow']]);
    await user.click(screen.getByText(/^Match #1 /));
    expect(marks()).toEqual([['x', 'yellow']]);
  });
});

describe('white space', () => {
  it('runs a pattern that is one space', async () => {
    open(' ', 'g', 'a b c');
    await waitFor(() => expect(matches()).toEqual([' @1', ' @3']));
  });

  it('searches a text that is only white space', async () => {
    open('\\s', 'g', ' \t');
    await waitFor(() => expect(matches()).toEqual([' @0', '\t@1']));
  });
});

describe('groups', () => {
  it('keeps the number of a group after one that did not take part', async () => {
    open('(a)|(b)', '', 'b');
    await waitFor(() => expect(matches()).toEqual(['b@0']));
    expect(screen.getByText('Groups: $2=b')).toBeTruthy();
  });

  it('lists numbered and named groups of a single match', async () => {
    open('(?<year>\\d{4})-(\\d\\d)', '', 'on 2026-01-15');
    await waitFor(() => expect(matches()).toEqual(['2026-01@3']));
    expect(screen.getByText('Groups: $1=2026, $2=01')).toBeTruthy();
    expect(screen.getByText('Named Groups: $year=2026')).toBeTruthy();
  });

  it('lists the groups of every match', async () => {
    open('(?<key>\\w)=(?<value>\\d)?', 'g', 'a=1 b=');
    await waitFor(() => expect(matches()).toEqual(['a=1@0', 'b=@4']));
    expect(screen.getByText('Groups: $1=a, $2=1')).toBeTruthy();
    expect(screen.getByText(/\$key=a, \$value=1$/)).toBeTruthy();
    expect(screen.getByText('Groups: $1=b')).toBeTruthy();
    expect(screen.getByText(/\$key=b$/)).toBeTruthy();
  });

  it('leaves out a named group that did not take part', async () => {
    open('(?<a>x)|(?<b>y)', '', 'x');
    await waitFor(() => expect(matches()).toEqual(['x@0']));
    expect(screen.getByText(/\$a=x$/)).toBeTruthy();
  });

  it('shows no group line without groups', async () => {
    open('(?:a)b', '', 'ab');
    await waitFor(() => expect(matches()).toEqual(['ab@0']));
    expect(screen.queryByText(/^Groups:/)).toBeNull();
  });
});

describe('highlighting', () => {
  it('marks every match and colours the groups of the selected one', async () => {
    const { user } = open('(\\d+)-(\\w+)!', 'g', '12-ab! 3-c!');
    await waitFor(() =>
      expect(marks()).toEqual([
        ['12-ab!', 'yellow'],
        ['3-c!', 'yellow'],
      ])
    );
    await user.click(screen.getByText(/^Match #1 /));
    expect(marks()).toEqual([
      ['12', 'blue'],
      ['-', 'yellow'],
      ['ab', 'green'],
      ['!', 'yellow'],
      ['3-c!', 'yellow'],
    ]);
  });

  it('selects a match with the keyboard', async () => {
    const { user } = open('b', 'g', 'abab');
    await waitFor(() => expect(matches()).toEqual(['b@1', 'b@3']));
    const rows = screen.getAllByRole('button', { name: /^Match #/ });
    const pressed = () => rows.map((row) => row.getAttribute('aria-pressed'));
    expect(pressed()).toEqual(['false', 'false']);
    rows[0].focus();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(pressed()).toEqual(['false', 'true']);
  });

  it('skips groups that did not take part', async () => {
    const { user } = open('(a)|(b)', '', 'b');
    await waitFor(() => expect(matches()).toEqual(['b@0']));
    await user.click(screen.getByText(/^Match #1 /));
    expect(marks()).toEqual([['b', 'green']]);
  });
});

describe('group positions', () => {
  it.each([
    ['a group whose text also occurs earlier', 'a(\\w)c(a)', 'aaca', 2],
    ['the last round of a repeated group', '(\\w)+', 'aaa', 1],
    ['a group after an equal character', '\\w-(\\w)', 'b-b', 1],
  ])('marks %s', async (_name, pattern, text, group) => {
    const { user } = open(pattern, '', text);
    await waitFor(() => expect(matches()).toEqual([`${text}@0`]));
    await user.click(screen.getByText(/^Match #1 /));
    const [from, to] = new RegExp(pattern, 'd').exec(text)!.indices![group]!;
    // Marks are adjacent and start with the match, so their lengths give positions
    let position = 0;
    const ranges = marks().map(([content, colour]) => {
      position += content!.length;
      return [position - content!.length, position, colour];
    });
    expect(ranges).toContainEqual([from, to, group === 1 ? 'blue' : 'green']);
    expect(position).toBe(text.length);
  });

  it('shows a nested group inside its parent, in order', async () => {
    const { user } = open('((a)b(c))d', '', 'abcd');
    await waitFor(() => expect(matches()).toEqual(['abcd@0']));
    await user.click(screen.getByText(/^Match #1 /));
    expect(marks()).toEqual([
      ['a', 'green'],
      ['b', 'blue'],
      ['c', 'yellow'], // third group colour
      ['d', 'yellow'],
    ]);
  });

  it('does not mark a group in a lookahead outside the match', async () => {
    const { user } = open('a(?=(b))', 'g', 'abab');
    await waitFor(() => expect(matches()).toEqual(['a@0', 'a@2']));
    await user.click(screen.getByText(/^Match #1 /));
    expect(marks()).toEqual([
      ['a', 'yellow'],
      ['a', 'yellow'],
    ]);
  });
});

describe('invalid patterns', () => {
  it.each([
    ['an open group', '(a', ''],
    ['nothing to repeat', '*a', ''],
    ['a broken range', '[z-a]', ''],
    ['flags that exclude each other', 'a', 'uv'],
  ])('shows the engine error for %s', async (_name, pattern, flags) => {
    open(pattern, flags, 'a');
    expect(await screen.findByText(/^Invalid (regular|flags)/)).toBeTruthy();
    expect(noMatches()).toBeTruthy();
  });

  it('shows results again once the pattern is fixed', async () => {
    open('(a', '', 'ba');
    expect(await screen.findByText(/^Invalid regular/)).toBeTruthy();
    fireEvent.change(patternInput(), { target: { value: '(a)' } });
    await waitFor(() => expect(matches()).toEqual(['a@1']));
    expect(screen.queryByText(/^Invalid regular/)).toBeNull();
  });

  it('hides the error with the next change and shows older matches as such', async () => {
    vi.useFakeTimers();
    const type = (value: string) =>
      fireEvent.change(patternInput(), { target: { value } });
    const error = () => screen.queryByText(/^Invalid regular/);
    const row = () =>
      screen.getByRole<HTMLButtonElement>('button', { name: /^Match #1/ });
    open('(a', '', 'ba', { replacementEnabled: true, replacement: 'x' });
    await wait(0);
    expect(error()).toBeTruthy();

    // 200 ms until typing counts as finished
    type('a');
    expect(error()).toBeNull();
    expect(matches()).toEqual([]);
    expect(noMatches()).toBeNull();
    await wait(200);
    expect(matches()).toEqual(['a@1']);
    expect(row().disabled).toBe(false);
    expect(marks()).toEqual([['a', 'yellow']]);
    expect(replaced()).toBe('bx');
    expect(screen.getByTitle<HTMLButtonElement>('Copy').disabled).toBe(false);

    type('b');
    await wait(199);
    expect(matches()).toEqual(['a@1']);
    expect(row().disabled).toBe(true);
    expect(screen.getByText('Matches')).toBeTruthy();
    expect(marks()).toEqual([]);
    expect(screen.getByTitle<HTMLButtonElement>('Copy').disabled).toBe(true);
    await wait(1);
    expect(matches()).toEqual(['b@0']);
    expect(screen.getByText('Matches (1)')).toBeTruthy();
    expect(replaced()).toBe('xa');

    type('');
    expect(matches()).toEqual([]);
    expect(noMatches()).toBeTruthy();
  });

  it('clears the results with the text', async () => {
    open('a', '', 'a');
    await waitFor(() => expect(matches()).toEqual(['a@0']));
    fireEvent.change(textInput(), { target: { value: '' } });
    await waitFor(() => expect(noMatches()).toBeTruthy());
  });
});

describe('slow patterns', () => {
  const SLOW = '^(a+)+$';
  const TEXT = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!';
  const stopped = () =>
    screen.queryByText('The search was stopped after 2 seconds.');
  const retry = () => screen.getByRole('button', { name: 'Try again' });
  const stored = () =>
    JSON.parse(localStorage.getItem(buildToolStateKey('regex'))!).state;
  const processing = () => screen.queryAllByText('Processing...').length;

  /** The pattern never ends, as long as `isSlow` is not changed */
  function openSlow(text = TEXT) {
    vi.useFakeTimers();
    const engine = { isSlow: true };
    const workers = stubRegexWorker(
      ({ pattern }) => pattern === SLOW && engine.isSlow
    );
    open(SLOW, '', text);
    return { engine, workers };
  }

  it('are stopped with the reason, and the pattern stays', async () => {
    const { workers } = openSlow();
    await wait(TIME_LIMIT_MS - 1);
    expect(processing()).toBe(1);
    expect(stopped()).toBeNull();
    expect(noMatches()).toBeNull();
    await wait(1);
    expect(screen.getByRole('alert').textContent).toMatch(
      /stopped after 2 seconds.*repetition inside a repetition.*for example a\+/
    );
    expect(processing()).toBe(0);
    expect(noMatches()).toBeNull();
    expect(workers.map(({ isTerminated }) => isTerminated)).toEqual([true, false]);
    expect(patternInput().value).toBe(SLOW);
    expect(stored()).toMatchObject({ pattern: SLOW, text: TEXT });
    // The explanation of the syntax does not depend on the search
    expect(screen.getByRole('button', { name: /^Pattern Features/ })).toBeTruthy();
  });

  it('are searched again after a change, without pressing anything', async () => {
    const { workers } = openSlow();
    await wait(500);
    fireEvent.change(patternInput(), { target: { value: '^a+' } });
    expect(stored().pattern).toBe('^a+');
    await wait(200);
    // Did not wait for the end of the slow one
    expect(matches()).toEqual([`${'a'.repeat(30)}@0`]);
    expect(workers[0].isTerminated).toBe(true);

    fireEvent.change(patternInput(), { target: { value: SLOW } });
    await wait(200);
    await wait(TIME_LIMIT_MS);
    expect(stopped()).toBeTruthy();
    fireEvent.change(textInput(), { target: { value: 'b' } });
    expect(stopped()).toBeNull();
    fireEvent.change(patternInput(), { target: { value: 'b' } });
    await wait(200);
    expect(matches()).toEqual(['b@0']);
  });

  it('can be tried again, with the message until there is a result', async () => {
    // Short enough to end in the thread of the test
    const { engine } = openSlow('aaa');
    await wait(TIME_LIMIT_MS);
    fireEvent.click(retry());
    expect(retry().getAttribute('aria-busy')).toBe('true');
    expect(stopped()).toBeTruthy();
    await wait(TIME_LIMIT_MS);
    expect(retry().getAttribute('aria-busy')).toBeNull();

    engine.isSlow = false;
    fireEvent.click(retry());
    await wait(0);
    expect(stopped()).toBeNull();
    expect(matches()).toEqual(['aaa@0']);
  });

  it('end with the tool', async () => {
    const { workers } = openSlow();
    await wait(100);
    cleanup();
    await wait(TIME_LIMIT_MS);
    expect(workers.map(({ isTerminated }) => isTerminated)).toEqual([true]);
  });

  it('are not tried without workers', async () => {
    vi.stubGlobal('Worker', undefined);
    const { user } = open('a', '', 'a');
    expect(
      await screen.findByText('This browser cannot run the search in the background.')
    ).toBeTruthy();
    expect(matches()).toEqual([]);
    expect(noMatches()).toBeNull();
    stubRegexWorker();
    await user.click(retry());
    await waitFor(() => expect(matches()).toEqual(['a@0']));
  });

  it('say that the worker broke down', async () => {
    const { workers } = openSlow();
    await wait(0);
    act(() => void workers[0].dispatchEvent(new Event('error')));
    expect(screen.getByRole('alert').textContent).toBe(
      'Background processing stopped unexpectedly. Please try again.'
    );
  });
});

it('shortens a very long match in the list, not its length', async () => {
  open('(?<all>.+)', '', 'x'.repeat(5000));
  const info = await screen.findByText('Match #1 at index 0 (length: 5000)');
  const shown = `${'x'.repeat(2000)}…`;
  expect(info.nextElementSibling!.textContent).toBe(shown);
  expect(screen.getByText(`Groups: $1=${shown}`)).toBeTruthy();
  expect(marks()).toEqual([['x'.repeat(5000), 'yellow']]);
});

describe('replacement', () => {
  it('says that a result is too long, next to the matches', async () => {
    open('a', 'g', 'a'.repeat(5000), {
      replacementEnabled: true,
      replacement: "$'",
    });
    expect(await screen.findByPlaceholderText(/^The result is too long/)).toBeTruthy();
    expect(replaced()).toBe('');
    expect(screen.getByText('Matches (1000)')).toBeTruthy();
  });

  it.each([
    ['the first match without g', 'a', '', 'banana', 'o', 'bonana'],
    ['every match with g', 'a', 'g', 'banana', 'o', 'bonono'],
    ['numbered groups', '(\\w+) (\\w+)', '', 'hello world', '$2 $1', 'world hello'],
    ['named groups', '(?<y>\\d+)/(?<m>\\d+)', 'g', '1/2 3/4', '$<m>.$<y>', '2.1 4.3'],
    ['the whole match', '\\d', 'g', 'a1b2', '[$&]', 'a[1]b[2]'],
    ['a literal dollar sign', 'x', '', 'x', '$$5', '$5'],
    ['nothing when there is no match', 'z', '', 'abc', 'x', 'abc'],
  ])('replaces %s', async (_name, pattern, flags, text, replacement, expected) => {
    open(pattern, flags, text, { replacementEnabled: true, replacement });
    await waitFor(() => expect(replaced()).toBe(expected));
  });

  it.each([
    ['a', 'y', 'aab', 'X'],
    ['a', 'gy', 'aaba', 'X'],
    ['a|b', 'iy', 'Aab', '[$&]'],
    ['x*', 'g', 'abc', '-'],
  ])('replaces /%s/%s in %s like String.replace', async (pattern, flags, text, replacement) => {
    open(pattern, flags, text, { replacementEnabled: true, replacement });
    const expected = text.replace(new RegExp(pattern, flags), replacement);
    await waitFor(() => expect(replaced()).toBe(expected));
  });

  it('deletes the matches when the replacement is empty', async () => {
    open('a', 'g', 'banana', { replacementEnabled: true, replacement: '' });
    await waitFor(() => expect(replaced()).toBe('bnn'));
  });

  it('shows an empty result when everything is deleted', async () => {
    open('.+', '', 'gone', { replacementEnabled: true, replacement: '' });
    await waitFor(() => expect(replaced()).toBe(''));
  });

  it('replaces all matches without the g flag when "All" is chosen', async () => {
    const { user } = open('a', '', 'banana', {
      replacementEnabled: true,
      replacement: 'o',
    });
    await waitFor(() => expect(replaced()).toBe('bonana'));
    await user.click(mode('All'));
    await waitFor(() => expect(replaced()).toBe('bonono'));
    expect(isMode('All')).toBe(true);
    expect(isFlagOn('g')).toBe(false);
    expect(matches()).toEqual(['a@1']);
    await user.click(mode('First'));
    await waitFor(() => expect(replaced()).toBe('bonana'));
  });

  it('appears when enabled, follows the g flag and can be copied', async () => {
    const { user } = open('a', '', 'aa');
    expect(screen.queryByPlaceholderText(/^Enter replacement/)).toBeNull();
    const toggle = screen.getByRole('switch', { name: 'Replacement Preview' });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    await user.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    await user.type(screen.getByLabelText('Replacement'), 'b');
    await waitFor(() => expect(replaced()).toBe('ba'));
    expect(isMode('First')).toBe(true);

    await user.click(screen.getByLabelText('g'));
    await waitFor(() => expect(replaced()).toBe('bb'));
    expect(isMode('All')).toBe(true);
    expect(mode('First').disabled).toBe(true);
    await user.click(screen.getByTitle('Copy'));
    expect(await navigator.clipboard.readText()).toBe('bb');

    await user.click(screen.getByLabelText('g'));
    await waitFor(() => expect(replaced()).toBe('ba'));
    expect(isMode('First')).toBe(true);
  });
});

describe('presets', () => {
  const toggle = () => screen.getByRole('button', { name: 'Presets' });

  it('fills in the pattern, flags and example', async () => {
    const { user } = renderApp(<regexTool.Component />);
    await user.click(toggle());
    await user.click(
      screen.getByRole('button', { name: /Matches ISO date format/ })
    );
    expect(patternInput().value).toBe('\\d{4}-\\d{2}-\\d{2}');
    expect(isFlagOn('g')).toBe(true);
    expect(toast.success).toHaveBeenCalledWith(
      'Applied preset: ISO Date (YYYY-MM-DD)'
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() =>
      expect(matches()).toEqual(['2024-01-15@7', '2023-12-25@19', '2025-03-08@31'])
    );
  });

  it('closes the list on a click outside, not on one inside', async () => {
    const { user } = renderApp(<regexTool.Component />);
    await user.click(toggle());
    await user.click(screen.getByText('Extraction'));
    expect(screen.getByText('Matches HTML tags')).toBeTruthy();
    await user.click(screen.getByRole('dialog').parentElement!);
    expect(screen.queryByText('Matches HTML tags')).toBeNull();
  });

  it('closes the list with Escape and returns to its button', async () => {
    const { user } = renderApp(<regexTool.Component />);
    await user.click(toggle());
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(toggle());
  });
});

describe('pattern features', () => {
  const summary = () =>
    screen.queryByRole('button', { name: /^Pattern Features/ });
  const searched = () =>
    waitFor(() => expect(matches().length > 0 || noMatches()).toBeTruthy());

  it('explains the syntax and flags in use', async () => {
    const { user } = open(
      '(?<word>\\w+)\\k<word>[^abc]{2,3}\\p{L}(?!x)',
      'giu',
      'x'
    );
    await searched();
    expect(screen.queryByText('Character Classes')).toBeNull();
    await user.click(summary()!);
    for (const text of [
      'Character Classes',
      'Word Character',
      'One or More',
      'Between N and M',
      'Named Capturing Group',
      'Named Backreference',
      'Negative Lookahead',
      'Negated Character Class',
      'Unicode Property',
      'Global',
      'Case Insensitive',
      'Unicode',
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    for (const text of ['Digit', 'Whitespace', 'Positive Lookahead', 'Sticky']) {
      expect(screen.queryByText(text)).toBeNull();
    }
  });

  it.each([
    ['abc', false, false],
    ['^abc', true, false],
    ['abc$', false, true],
    ['(^a|b$)', true, true],
    ['[^a]', false, false],
    ['[$^]', false, false],
    ['\\^\\$', false, false],
    ['\\\\$', false, true],
    ['[\\]^]$', false, true],
  ])('lists the anchors of %s', async (pattern, start, end) => {
    const { user } = open(pattern, '', 'x');
    await searched();
    // "abc" uses no syntax to explain
    const button = summary();
    expect(button !== null).toBe(pattern !== 'abc');
    if (button) await user.click(button);
    expect(screen.queryByText('Start of String') !== null).toBe(start);
    expect(screen.queryByText('End of String') !== null).toBe(end);
  });

  it('needs no text, and stays open while the pattern changes', async () => {
    const { user } = open('\\d', '', '');
    await searched();
    await user.click(summary()!);
    fireEvent.change(patternInput(), { target: { value: '\\d+' } });
    expect(await screen.findByText('One or More')).toBeTruthy();
    expect(screen.getByText('Digit')).toBeTruthy();
  });

  it('is empty without a pattern', () => {
    open('', 'g', 'x');
    expect(summary()).toBeNull();
  });
});

it('shares the test but not the selected match', async () => {
  const { user } = open('a', 'g', 'a', { selectedMatchIndex: 0 });
  await user.click(screen.getByTitle('Share State'));
  await user.click(screen.getByRole('button', { name: 'Copy Link' }));
  const link = new URL(await navigator.clipboard.readText());
  const shared = decodeSharePayload<object>(link.hash.slice(3), 'regex');
  expect(shared).toMatchObject({ pattern: 'a', text: 'a' });
  expect(shared).not.toHaveProperty('selectedMatchIndex');
});

it('removes pattern and text on reset', async () => {
  const { user } = open('a', 'g', 'a');
  await user.click(screen.getByTitle('Reset Tool'));
  expect(patternInput().value).toBe('');
  expect(textInput().value).toBe('');
  expect(isFlagOn('g')).toBe(false);
});
