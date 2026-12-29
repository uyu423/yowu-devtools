import { describe, expect, it } from 'vitest';
import {
  buildRows,
  findLast,
  getDepth,
  getRowEnd,
  getRowLength,
  getStringEnd,
  indexJsonLines,
  indexTextLines,
  translateLines,
} from './jsonLines';

const read = (data: unknown, indent = 2) => {
  const text = JSON.stringify(data, null, indent);
  return { text, lines: indexJsonLines(text) };
};

describe('indexTextLines', () => {
  it.each([
    ['', [0], 0],
    ['one', [0], 3],
    ['ab\n\nlonger\nc', [0, 3, 4, 11], 6],
    ['end\n', [0, 4], 3],
  ])('finds the lines of %j', (text, starts, maxLength) => {
    const lines = indexTextLines(text);
    expect([...lines.starts]).toEqual(starts);
    expect(lines.maxLength).toBe(maxLength);
  });
});

describe('indexJsonLines', () => {
  it('finds brackets, their content and parents', () => {
    const { lines } = read({ a: [1, { b: [] }], c: '}' });
    // 0 {   1 "a": [   2 1,   3 {   4 "b": []   5 }   6 ],   7 "c": "}"   8 }
    expect([...lines.starts]).toEqual([0, 2, 11, 18, 24, 38, 44, 49, 60]);
    expect([...lines.ends]).toEqual([8, 6, 0, 5, 0, 0, 0, 0, 0]);
    expect([...lines.counts]).toEqual([2, 2, 0, 1, 0, 0, 0, 0, 0]);
    expect([...lines.parents]).toEqual([0, 1, 2, 2, 4, 2, 1, 1, 0]);
    expect([0, 1, 2, 4, 8].map((line) => getDepth(lines, line))).toEqual([0, 1, 2, 3, 0]);
    expect(lines).toMatchObject({ indent: 2, maxLength: 13 });
  });

  it('is not confused by brackets in strings and keys', () => {
    const { lines } = read({ '[': '[', '}': ['{', ']', '[]'], '\\"{': 1 }, 4);
    expect([...lines.ends]).toEqual([8, 0, 6, 0, 0, 0, 0, 0, 0]);
    expect(lines.counts[0]).toBe(3);
    expect(lines.counts[2]).toBe(3);
    expect(lines.indent).toBe(4);
  });

  it.each(['1', '""', '[]', '{}', ''])('accepts the single line %j', (text) => {
    const lines = indexJsonLines(text);
    expect([...lines.starts]).toEqual([0]);
    expect([...lines.ends]).toEqual([0]);
    expect(lines.maxLength).toBe(text.length);
  });
});

describe('buildRows', () => {
  const list = (text: string, starts: Uint32Array, rowLength: number) => {
    const rows = buildRows(text, starts, rowLength);
    return Array.from({ length: rows.count }, (_, row) =>
      text.slice(rows.starts[row], getRowEnd(text, starts, rows, row))
    );
  };

  it('splits long lines', () => {
    const text = 'abcdefgh\nij\n\nklmno';
    expect(list(text, new Uint32Array([0, 9, 12, 13]), 4)).toEqual([
      'abcd',
      'efgh',
      'ij',
      '',
      'klmn',
      'o',
    ]);
  });

  it('never splits a character of two code units', () => {
    const parts = list('a😀😀😀😀', new Uint32Array(1), 4);
    expect(parts).toEqual(['a😀', '😀😀', '😀']);
    // The shortest possible rows still fit into the arrays
    const emoji = '😀'.repeat(100);
    expect(list(emoji, new Uint32Array(1), 3)).toEqual(Array(100).fill('😀'));
  });

  it('leaves out the content of closed brackets', () => {
    const { text, lines } = read({ a: [1, [2]], b: { c: 3 }, d: 4 });
    const shown = (isOpen: (line: number, depth: number) => boolean) => [
      ...buildRows(text, lines.starts, 100, { ends: lines.ends, isOpen }).lines,
    ];
    expect(shown(() => true)).toEqual([...lines.starts.keys()]);
    expect(shown((_, depth) => depth < 1)).toEqual([0, 1, 7, 10, 11]);
    expect(shown((line, depth) => depth < 1 || line === 1)).toEqual([0, 1, 2, 3, 6, 7, 10, 11]);
    expect(shown(() => false)).toEqual([0]);
  });

  it('fills whole display lines if a line has to be split', () => {
    expect(getRowLength(80, 2000)).toBe(2000);
    expect(getRowLength(80, 2001)).toBe(2000);
    expect(getRowLength(73, 2001)).toBe(1971); // 27 * 73
    expect(getRowLength(3000, 5000)).toBe(2000);
  });
});

it('finds the last value that is not greater', () => {
  const values = [2, 4, 4, 9];
  expect([1, 2, 3, 4, 8, 9, 99].map((target) => findLast(values, target))).toEqual([
    0, 0, 0, 2, 2, 3, 3,
  ]);
});

it('finds the end of a string with escaped quotes', () => {
  expect(getStringEnd('"a" "b"', 0)).toBe(3);
  expect(getStringEnd('"a\\"b"', 0)).toBe(6);
  expect(getStringEnd('"a\\\\" "b"', 0)).toBe(5);
});

describe('translateLines', () => {
  const lineOf = ({ text }: { text: string }, content: string) =>
    text.split('\n').findIndex((line) => line.includes(content));

  it('follows keys and positions', () => {
    const from = read({ a: { x: 1 }, list: [[1], 5, { deep: [2] }] });
    const to = read({ first: [0], list: [[7, 8], 5, { other: 1, deep: [2] }], a: { x: 1 } }, 4);
    const selected = [0, lineOf(from, '"a"'), lineOf(from, '"list"') + 1, lineOf(from, '"deep"')];
    expect([...translateLines(selected, from, to)]).toEqual([
      0,
      lineOf(to, '"a"'),
      lineOf(to, '"list"') + 1,
      lineOf(to, '"deep"'),
    ]);
  });

  it('drops what is gone or no longer a bracket', () => {
    const from = read({ a: { x: 1 }, b: [1], c: [[1], [2]] });
    const to = read({ b: 1, c: [[1]] });
    const selected = ['"a"', '"b"'].map((key) => lineOf(from, key));
    selected.push(lineOf(from, '"c"') + 4);
    expect(translateLines(selected, from, to).size).toBe(0);
  });
});
