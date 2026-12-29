import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TextSearch } from '@/hooks/useTextSearch';
import { renderApp } from '@/test/renderApp';
import { JsonTreeView } from './JsonTreeView';

interface TreeProps {
  text: string;
  expandLevel: number;
  search?: TextSearch;
}

/** For text as JSON.stringify writes it with an indent of 2 */
function renderText(text: string, expandLevel = Infinity) {
  let props: TreeProps = { text, expandLevel };
  const { container, rerender } = render(<JsonTreeView {...props} />);
  const update = (changes: Partial<TreeProps>) => {
    props = { ...props, ...changes };
    rerender(<JsonTreeView {...props} />);
  };
  return {
    container,
    text: () => container.textContent,
    setLevel: (level: number) => update({ expandLevel: level }),
    update,
  };
}
const toText = (data: unknown) => JSON.stringify(data, null, 2);
const renderTree = (data: unknown, expandLevel?: number) =>
  renderText(toText(data), expandLevel);

const scalars: [string, string][] = [
  ['null', 'null'],
  ['a string', '"text"'],
  ['an empty string', '""'],
  ['a string of brackets', String.raw`"[{\"a\":["`],
  ['a string that ends with a backslash', String.raw`"\\"`],
  ['a number', '-1.5'],
  ['zero', '0'],
  ['a boolean', 'false'],
  ['an empty array', '[]'],
  ['an empty object', '{}'],
  ['a big integer', '9007199254740993'],
  ['a number beyond the range of JavaScript', '1e400'],
];

describe('values', () => {
  it.each(scalars)('shows %s', (_name, value) => {
    expect(renderText(value).text()).toBe(value);
  });

  it.each(scalars)(
    'shows %s inside an object, with a comma unless it is last',
    (_name, value) => {
      expect(renderText(`{\n  "a": ${value},\n  "b": ${value}\n}`).text()).toBe(
        `▾{"a":${value},"b":${value}}`
      );
    }
  );

  it('keeps an empty key visible', () => {
    expect(renderTree({ '': 1 }).text()).toBe('▾{"":1}');
  });

  it('gives each type its colour token, which has a value for both themes', () => {
    renderTree({ s: 'x', n: 1, b: true, z: null });
    for (const [value, token] of [
      ['"s"', 'text-foreground'],
      ['"x"', 'text-code-string'],
      ['1', 'text-code-number'],
      ['true', 'text-code-keyword'],
      ['null', 'text-muted'],
    ]) {
      expect(screen.getByText(value).className, value).toBe(token);
    }
  });

  it('shows exact numbers as numbers at every level', () => {
    const { text } = renderText(
      '{\n  "a": [\n    1e400,\n    "x"\n  ],\n  "b": 12345678901234567890\n}'
    );
    expect(text()).toBe('▾{▾"a":[1e400,"x"],"b":12345678901234567890}');
    expect(screen.getByText('1e400').className).toContain('text-code-number');
  });

  it('links web addresses safely and leaves other text alone', async () => {
    renderTree({ url: 'https://example.com/a', other: 'ftp://example.com' });
    const link = screen.getByRole<HTMLAnchorElement>('link');
    expect(link.href).toBe('https://example.com/a');
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');
    await userEvent.click(link);
    expect(screen.getByRole('link')).toBe(link);
  });

  it('links to the address without the escapes of JSON', () => {
    renderText(String.raw`"https://example.com/?q=\u0061\"b"`);
    expect(screen.getByRole<HTMLAnchorElement>('link').getAttribute('href')).toBe(
      'https://example.com/?q=a"b'
    );
  });
});

it('points out the marked lines', () => {
  const { container } = render(
    <JsonTreeView
      text={toText({ a: 1, b: { c: 2 } })}
      expandLevel={Infinity}
      marks={new Uint8Array([0, 0, 1, 1, 1, 0])}
    />
  );
  const marked = [...container.querySelectorAll('[data-marked]')];
  expect(marked.map((row) => row.textContent)).toEqual(['▾"b":{', '"c":2', '}']);
  for (const row of marked) expect(row.className).toContain('bg-match');
  expect(container.querySelectorAll('.bg-match')).toHaveLength(3);
});

describe('expanding', () => {
  const data = { list: [1, 2, 3], user: { name: 'kim', age: 3 }, end: [[1]] };

  it('expands down to the requested level and summarizes the rest', () => {
    expect(renderTree(data, 1).text()).toBe(
      '▾{▸"list":[...](3 items),▸"user":{...}(2 keys),▸"end":[...](1 items)}'
    );
  });

  it('closes everything at level zero', () => {
    expect(renderTree(data, 0).text()).toBe('▸{...}(3 keys)');
    expect(renderTree([1, 2], 0).text()).toBe('▸[...](2 items)');
  });

  it('follows a changed level', () => {
    const { text, setLevel } = renderTree(data, 0);
    setLevel(Infinity);
    expect(text()).toBe(
      '▾{▾"list":[1,2,3],▾"user":{"name":"kim","age":3},▾"end":[▾[1]]}'
    );
    setLevel(1);
    expect(text()).toContain('"list":[...]');
  });

  it('toggles one node without affecting the others', async () => {
    const { text } = renderTree(data, 1);
    await userEvent.click(screen.getByText('"user"'));
    expect(text()).toContain('"name":"kim"');
    expect(text()).toContain('"list":[...]');
    await userEvent.click(screen.getByText('"user"'));
    expect(text()).not.toContain('"name"');
    await userEvent.click(screen.getByText('"list"'));
    expect(text()).toContain('"list":[1,2,3]');
  });

  it('forgets toggled nodes when the level changes', async () => {
    const { text, setLevel } = renderTree(data, 1);
    await userEvent.click(screen.getByText('"user"'));
    setLevel(1);
    expect(text()).toContain('"name":"kim"');
    setLevel(2);
    expect(text()).toContain('"list":[1,2,3]');
    await userEvent.click(screen.getByText('"list"'));
    expect(text()).toContain('"list":[...]');
    setLevel(1);
    expect(text()).not.toContain('"name"');
    setLevel(2);
    expect(text()).toContain('"list":[1,2,3]');
  });

  it('separates collapsed siblings inside an array', () => {
    expect(renderTree([[1], { a: 1 }, [2]], 1).text()).toBe(
      '▾[▸[...](1 items),▸{...}(1 keys),▸[...](1 items)]'
    );
  });
});

describe('keyboard and languages', () => {
  it('opens and closes a node with the keyboard', async () => {
    const user = userEvent.setup();
    const { text } = renderTree({ user: { name: 'kim' }, list: [1] }, 1);
    const toggle = screen.getByRole('button', { name: 'user (1 keys)' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(toggle);
    await user.keyboard('{Enter}');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(text()).toContain('"name":"kim"');
    await user.keyboard(' ');
    expect(text()).not.toContain('"name"');
    expect(screen.getByRole('button', { name: 'list (1 items)' })).toBeTruthy();
  });

  it('counts in the current language', () => {
    const { container } = renderApp(
      <JsonTreeView text={toText([[1, 2], { a: 1 }])} expandLevel={1} />,
      '/ko-KR/'
    );
    expect(container.textContent).toBe(
      '▾[▸[...](2개 항목),▸{...}(1개 키)]'
    );
  });

  it('moves between nodes and opens and closes them with the arrow keys', async () => {
    const user = userEvent.setup();
    renderTree({ a: { b: { c: 1 } }, d: [1] }, 1);
    const focused = () => document.activeElement!.getAttribute('aria-label');
    const isOpen = () => document.activeElement!.getAttribute('aria-expanded');
    await user.tab();
    expect(focused()).toBe('2 keys');
    await user.keyboard('{ArrowUp}');
    expect(focused()).toBe('2 keys');
    await user.keyboard('{ArrowDown}');
    expect(focused()).toBe('a (1 keys)');
    await user.keyboard('{ArrowRight}');
    expect([focused(), isOpen()]).toEqual(['a (1 keys)', 'true']);
    await user.keyboard('{ArrowRight}');
    expect([focused(), isOpen()]).toEqual(['b (1 keys)', 'false']);
    // Already closed: goes to the parent, which is closed next
    await user.keyboard('{ArrowLeft}');
    expect([focused(), isOpen()]).toEqual(['a (1 keys)', 'true']);
    await user.keyboard('{ArrowLeft}');
    expect([focused(), isOpen()]).toEqual(['a (1 keys)', 'false']);
    await user.keyboard('{End}');
    expect(focused()).toBe('d (1 items)');
    await user.keyboard('{ArrowDown}');
    expect(focused()).toBe('d (1 items)');
    await user.keyboard('{ArrowUp}');
    expect(focused()).toBe('a (1 keys)');
    await user.keyboard('x{Control>}{Home}{/Control}');
    expect(focused()).toBe('a (1 keys)');
    await user.keyboard('{Home}{ArrowLeft}{ArrowLeft}');
    expect([focused(), isOpen()]).toEqual(['2 keys', 'false']);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('leaves the keys of links to the browser', () => {
    renderTree(['https://example.com']);
    // False would mean that the default was prevented
    expect(fireEvent.keyDown(screen.getByRole('link'), { key: 'ArrowDown' })).toBe(true);
  });
});

describe('large documents', () => {
  const COUNT = 3000;
  const items = Array.from({ length: COUNT }, (_, id) => ({ id, name: `item ${id}` }));
  // Every object takes 4 lines, the array 2
  const ROWS = COUNT * 4 + 2;
  /** Assumed without a layout */
  const LINE_HEIGHT = 20;
  const tree = () => document.querySelector<HTMLElement>('.json-tree-view')!;
  const rows = () => [...document.querySelectorAll('[role=listitem]')];
  const buttons = () => [...document.querySelectorAll('button')];
  const scrollTo = (top: number) => {
    tree().scrollTop = top;
    fireEvent.scroll(tree());
  };

  it('renders only the rows around the visible part', () => {
    renderTree(items);
    // 600 px and 300 px below
    expect(rows().length).toBeGreaterThanOrEqual(45);
    expect(rows().length).toBeLessThan(60);
    expect(rows()[0].getAttribute('aria-setsize')).toBe(String(ROWS));
    expect((tree().firstElementChild as HTMLElement).style.height).toBe(
      `${ROWS * LINE_HEIGHT}px`
    );

    scrollTo(1500 * 4 * LINE_HEIGHT);
    expect(screen.getByText('"item 1500"')).toBeTruthy();
    expect(screen.queryByText('"item 0"')).toBeNull();
    expect(rows().length).toBeLessThan(80);
    const positions = rows().map((row) => Number(row.getAttribute('aria-posinset')));
    expect(positions).toEqual(positions.map((_, index) => positions[0] + index));
  });

  it('counts a closed node as one row', () => {
    renderTree(items, 1);
    expect(rows()[1].getAttribute('aria-setsize')).toBe(String(COUNT + 2));
    fireEvent.click(buttons()[1]);
    expect(rows()[1].getAttribute('aria-setsize')).toBe(String(COUNT + 5));
    expect(screen.getByText('"item 0"')).toBeTruthy();
  });

  it('keeps the focus while its row is scrolled away', () => {
    renderTree(items);
    const [, toggle] = buttons();
    fireEvent.focusIn(toggle);
    toggle.focus();
    scrollTo(100_000);
    expect(document.activeElement).toBe(toggle);
    expect(rows()[0].getAttribute('aria-posinset')).toBe('2');
    const count = rows().length;
    scrollTo(0);
    expect(document.activeElement).toBe(toggle);
    scrollTo(100_000);
    fireEvent.blur(toggle);
    expect(rows()).toHaveLength(count - 1);
  });

  it('goes to the last node and keeps its focus while scrolling up', async () => {
    const user = userEvent.setup();
    renderTree(items);
    await user.tab();
    await user.keyboard('{End}');
    const last = document.activeElement!;
    // The last object starts 5 rows before the end
    expect(last.closest('[role=listitem]')!.getAttribute('aria-posinset')).toBe(
      String(ROWS - 4)
    );
    scrollTo(0);
    expect(document.activeElement).toBe(last);
    expect(rows().at(-1)!.contains(last)).toBe(true);
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(buttons()[0]);
  });
});

describe('search and changed text', () => {
  const data = { a: { b: ['x', 'needle'] }, c: { d: 1 } };
  const text = toText(data);
  const find = (request: number): TextSearch => {
    const start = text.indexOf('needle');
    return { length: 6, matches: [start], current: { start, request } };
  };

  it('opens the nodes around a match, and only those', () => {
    const { text: shown, update } = renderText(text, 1);
    update({ search: find(1) });
    expect(document.querySelector('mark[data-current]')?.textContent).toBe('needle');
    expect(shown()).toBe('▾{▾"a":{▾"b":["x","needle"]},▸"c":{...}(1 keys)}');
  });

  it('opens a node again that the user has closed', async () => {
    const { update } = renderText(text);
    await userEvent.click(screen.getByText('"a"'));
    expect(screen.queryByText('"b"')).toBeNull();
    update({ search: find(1) });
    expect(document.querySelector('mark')?.textContent).toBe('needle');
  });

  it('does not open anything for a search from the last visit', () => {
    const { text: shown, update } = renderText(text, 1);
    update({ search: find(0) });
    expect(shown()).toBe('▾{▸"a":{...}(1 keys),▸"c":{...}(1 keys)}');
  });

  it('keeps toggled nodes when the document changes', async () => {
    const { text: shown, update } = renderText(text, 1);
    await userEvent.click(screen.getByText('"c"'));
    update({ text: toText({ new: [1], ...data }) });
    expect(shown()).toBe('▾{▸"new":[...](1 items),▸"a":{...}(1 keys),▾"c":{"d":1}}');
  });
});

describe('copying a selection', () => {
  /** What the tree puts into the clipboard, or null if it leaves that to the browser */
  function copy(select: (range: Range) => void): string | null {
    const range = document.createRange();
    select(range);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    const setData = vi.fn();
    const tree = document.querySelector('.json-tree-view')!;
    if (fireEvent.copy(tree, { clipboardData: { setData } })) return null;
    const [type, copied] = setData.mock.calls[0];
    expect(type).toBe('text/plain');
    return copied;
  }
  const selectAll = (range: Range) => range.selectNodeContents(screen.getByRole('list'));

  it('copies rows as lines without the arrows', () => {
    renderTree({ a: [1], b: 'x' });
    expect(copy(selectAll)).toBe('{\n"a":[\n1\n],\n"b":"x"\n}');
  });

  it('copies a part of a value', () => {
    renderTree(['some text']);
    const node = screen.getByText('"some text"').firstChild!;
    expect(
      copy((range) => {
        range.setStart(node, 1);
        range.setEnd(node, 5);
      })
    ).toBe('some');
  });

  it('leaves an empty selection and one beyond the tree to the browser', () => {
    renderTree([1]);
    expect(copy((range) => range.setStart(screen.getByRole('list'), 0))).toBeNull();
    expect(copy((range) => range.selectNodeContents(document.body))).toBeNull();
  });

  it('splits a very long value into rows and copies it in one piece', () => {
    const value = 'abcdefghi '.repeat(210);
    const { container } = renderTree([value]);
    // The value with its indent and quotes has 2,104 characters, a row at most 2,000
    const lengths = [...container.querySelectorAll('[data-row]')].map(
      (row) => row.textContent!.length
    );
    expect(lengths).toEqual([2, 1998, 104, 1]);
    expect(copy(selectAll)).toBe(`[\n"${value}"\n]`);
  });
});
