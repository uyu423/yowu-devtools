import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { JsonTreeView } from './JsonTreeView';

function renderTree(data: unknown, expandLevel = Infinity, isDark = false) {
  const tree = (level: number) => (
    <JsonTreeView data={data} expandLevel={level} isDark={isDark} />
  );
  const { container, rerender } = render(tree(expandLevel));
  return {
    text: () => container.textContent,
    setLevel: (level: number) => rerender(tree(level)),
  };
}

const scalars: [string, unknown, string][] = [
  ['null', null, 'null'],
  ['undefined', undefined, 'undefined'],
  ['a string', 'text', '"text"'],
  ['an empty string', '', '""'],
  ['a number', -1.5, '-1.5'],
  ['zero', 0, '0'],
  ['a boolean', false, 'false'],
  ['an empty array', [], '[]'],
  ['an empty object', {}, '{}'],
  ['a big integer', 9007199254740993n, '9007199254740993'],
];

describe('values', () => {
  it.each(scalars)('shows %s', (_name, value, expected) => {
    expect(renderTree(value).text()).toBe(expected);
  });

  it.each(scalars)(
    'shows %s inside an object, with a comma unless it is last',
    (_name, value, expected) => {
      expect(renderTree({ a: value, b: value }).text()).toBe(
        `▾{"a":${expected},"b":${expected}}`
      );
    }
  );

  it('keeps an empty key visible', () => {
    expect(renderTree({ '': 1 }).text()).toBe('▾{"":1}');
  });

  it('shows the same content in the dark theme', () => {
    const data = { s: 'x', n: 1, b: true };
    expect(renderTree(data, Infinity, true).text()).toBe(
      '▾{"s":"x","n":1,"b":true}'
    );
  });

  it('shows marked strings as numbers at every level', () => {
    const { container } = render(
      <JsonTreeView
        data={{ a: ['n:1e400', 'x'], b: 'n:12345678901234567890' }}
        expandLevel={Infinity}
        isDark={false}
        exactNumberPrefix="n:"
      />
    );
    expect(container.textContent).toBe(
      '▾{▾"a":[1e400,"x"],"b":12345678901234567890}'
    );
    expect(screen.getByText('1e400').className).toContain('text-purple-600');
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
      <JsonTreeView data={[[1, 2], { a: 1 }]} expandLevel={1} isDark={false} />,
      '/ko-KR/'
    );
    expect(container.textContent).toBe(
      '▾[▸[...](2개 항목),▸{...}(1개 키)]'
    );
  });
});
