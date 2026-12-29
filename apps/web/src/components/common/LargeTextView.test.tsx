import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TextSearch } from '@/hooks/useTextSearch';
import { indexJsonLines } from '@/lib/jsonLines';
import { LargeTextView } from './LargeTextView';

const region = () => screen.getByRole('region', { name: 'Result' });
const rows = () => [...document.querySelectorAll<HTMLElement>('[data-row]')];
const scrollTo = (top: number) => {
  region().scrollTop = top;
  fireEvent.scroll(region());
};

/** Search as in useTextSearch, with one match */
const find = (text: string, query: string): TextSearch => {
  const start = text.indexOf(query);
  return { length: query.length, matches: [start], current: { start, request: 1 } };
};

function copyAll() {
  window.getSelection()!.selectAllChildren(document.querySelector('pre')!);
  const setData = vi.fn();
  fireEvent.copy(region(), { clipboardData: { setData } });
  return setData.mock.calls[0];
}

describe('LargeTextView', () => {
  const array = JSON.stringify(Array.from({ length: 5000 }, (_, n) => `v${n}`), null, 2);
  const line = JSON.stringify(Array.from({ length: 50_000 }, (_, n) => n));

  it('can be scrolled with the keyboard', () => {
    render(<LargeTextView text="[]" label="Result" />);
    expect(region().tabIndex).toBe(0);
    expect(region().textContent).toBe('[]');
  });

  it('renders only the visible lines', () => {
    render(<LargeTextView text={array} lines={indexJsonLines(array)} label="Result" />);
    expect(rows().length).toBeLessThan(60);
    expect(array.startsWith(region().textContent!)).toBe(true);
    scrollTo(3000 * 20);
    expect(rows().length).toBeLessThan(80);
    expect(region().textContent).toContain('"v3000",\n');
    expect(region().textContent).not.toContain('"v0"');
  });

  it('renders only a part of one very long line, without gaps', () => {
    render(<LargeTextView text={line} label="Result" />);
    const shown = region().textContent!;
    expect(shown.length).toBeLessThan(10_000);
    expect(line.startsWith(shown)).toBe(true);
    // 2,000 characters fill 25 lines of 80
    scrollTo(500 * 25 * 20 * 0.1);
    const middle = region().textContent!;
    expect(middle.length).toBeLessThan(10_000);
    expect(middle).not.toContain('\n');
    expect(line).toContain(middle);
    expect(line.startsWith(middle)).toBe(false);
  });

  it('copies the lines as they are in the text', () => {
    const text = '[\n  "a",\n  "b"\n]';
    render(<LargeTextView text={text} lines={indexJsonLines(text)} label="Result" />);
    expect(copyAll()).toEqual(['text/plain', text]);
  });

  it('copies a split line in one piece', () => {
    const text = 'x'.repeat(3000);
    render(<LargeTextView text={text} label="Result" />);
    expect(rows()).toHaveLength(2);
    expect(copyAll()).toEqual(['text/plain', text]);
  });

  it('scrolls to a match', () => {
    const view = render(<LargeTextView text={line} label="Result" />);
    expect(region().textContent).not.toContain('40000');
    view.rerender(<LargeTextView text={line} label="Result" search={find(line, ',40000,')} />);
    expect(document.querySelector('mark[data-current]')?.textContent).toBe(',40000,');
  });

  it('marks a match that goes on in the next row', () => {
    const text = `${'x'.repeat(1998)}find${'y'.repeat(100)}`;
    render(<LargeTextView text={text} label="Result" search={find(text, 'find')} />);
    expect([...document.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual([
      'fi',
      'nd',
    ]);
    expect(region().textContent).toBe(text);
  });

  it('shows a changed text', () => {
    const view = render(<LargeTextView text={line} label="Result" />);
    scrollTo(1000);
    view.rerender(<LargeTextView text="[1]" label="Result" />);
    expect(region().textContent).toBe('[1]');
  });
});
