/// <reference types="node" />
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  computeLineDiff,
  createUnifiedDiff,
  diffCharacters,
  normalizeText,
  toOriginalSegments,
} from './textDiff';

const EXACT = { ignoreWhitespace: false, ignoreCase: false };
const WHITESPACE = { ignoreWhitespace: true, ignoreCase: false };
const CASE = { ignoreWhitespace: false, ignoreCase: true };
const BOTH = { ignoreWhitespace: true, ignoreCase: true };

/** Repeatable pseudo-random numbers below `limit` */
function createRandom(seed: number) {
  let state = seed;
  return (limit: number) => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor((state / 2147483648) * limit);
  };
}

/** Random texts of short lines, with or without a final line break */
function randomPairs(count: number, words: string[]): [string, string][] {
  const random = createRandom(42);
  const text = () => {
    const lines = Array.from(
      { length: random(14) },
      () => words[random(words.length)]
    );
    return lines.join('\n') + (random(2) ? '\n' : '');
  };
  return Array.from({ length: count }, () => [text(), text()]);
}

const PAIRS = randomPairs(150, ['a', 'A', 'b', 'b ', ' a', 'a b', 'ab', '', '\t', 'c']);

describe('unified diff', () => {
  let dir: string;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'unified-diff-'));
  });
  afterAll(() => rmSync(dir, { recursive: true }));

  /** What the real tool makes of the original and the export */
  function apply(original: string, patch: string) {
    const file = join(dir, 'text.txt');
    writeFileSync(file, original);
    writeFileSync(join(dir, 'diff.txt'), patch);
    execFileSync('git', ['apply', '--whitespace=nowarn', 'diff.txt'], {
      cwd: dir,
      env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(dir) },
    });
    return readFileSync(file, 'utf8');
  }

  it.each([
    ['a changed line', 'a\nb\nc\n', 'a\nB\nc\n'],
    ['no final line break on both sides', 'a\nb', 'a\nc'],
    ['a removed final line break', 'a\nb\n', 'a\nb'],
    ['an added final line break', 'a\nb', 'a\nb\n'],
    ['a line after a missing final line break', 'a', 'a\nb'],
    ['an empty original', '', 'a\nb\n'],
    ['an empty original without final line break', '', 'a'],
    ['a blank last line', 'a\n', 'a\n\n'],
    ['Windows line breaks', 'a\r\nb\r\n', 'a\r\nc\r\n'],
    ['text that looks like a diff', '-- a\n+b\n', '--- a\n+++ b\n@@ -1 +1 @@\n'],
    ['text beyond ASCII', '한글\n😀\n', '한글\n😁\n'],
  ])('is accepted by git apply for %s', (_name, left, right) => {
    expect(apply(left, createUnifiedDiff(left, right, EXACT, 3))).toBe(right);
  });

  it.each([1, 3, 10])('is accepted for random texts with context %i', (context) => {
    for (const [left, right] of PAIRS.slice(0, 50)) {
      // Git deletes a file that a patch empties
      if (left === right || !right) continue;
      expect(apply(left, createUnifiedDiff(left, right, EXACT, context))).toBe(right);
    }
  }, 30_000);

  it('still applies when differences are ignored', () => {
    for (const [left, right] of PAIRS.slice(0, 50)) {
      const patch = createUnifiedDiff(left, right, BOTH, 3);
      if (!patch || !right) continue;
      expect(normalizeText(apply(left, patch), BOTH)).toBe(
        normalizeText(right, BOTH)
      );
    }
  }, 30_000);

  it('describes a removed text', () => {
    expect(createUnifiedDiff('a\nb', '', EXACT, 3)).toBe(
      '--- a/text.txt\n+++ b/text.txt\n@@ -1,2 +0,0 @@\n-a\n-b\n\\ No newline at end of file\n'
    );
  });

  it('is empty for equal texts', () => {
    expect(createUnifiedDiff('a\n', 'a\n', EXACT, 3)).toBe('');
    expect(createUnifiedDiff('', '', EXACT, 3)).toBe('');
  });
});

describe('agreement between views', () => {
  it.each([
    ['nothing', EXACT],
    ['white space', WHITESPACE],
    ['letter case', CASE],
    ['both', BOTH],
  ])('finds changes in both views or in neither when ignoring %s', (_name, options) => {
    for (const [left, right] of PAIRS) {
      const segments = toOriginalSegments(
        diffCharacters(normalizeText(left, options), normalizeText(right, options)),
        left,
        right,
        options
      );
      const differs = normalizeText(left, options) !== normalizeText(right, options);
      expect(segments.some(({ op }) => op !== 0)).toBe(differs);
      if (differs) {
        expect(
          computeLineDiff(left, right, options).some(({ type }) => type !== 'same')
        ).toBe(true);
      }
      // Nothing of the original texts gets lost
      expect(segments.map((segment) => segment.left).join('')).toBe(left);
      expect(segments.map((segment) => segment.right).join('')).toBe(right);
    }
  });

  it('keeps positions when a lower-case letter is longer than the capital', () => {
    const [left, right] = ['İİ x', 'ii y'];
    expect(
      toOriginalSegments(
        diffCharacters(normalizeText(left, CASE), normalizeText(right, CASE)),
        left,
        right,
        CASE
      )
    ).toEqual([
      { op: 0, left: 'İİ ', right: 'ii ' },
      { op: -1, left: 'x', right: '' },
      { op: 1, left: '', right: 'y' },
    ]);
  });
});

describe('very many different lines', () => {
  it('shows everything as replaced, without mixing lines up', () => {
    const left = Array.from({ length: 65_600 }, (_, i) => `line ${i}`);
    const entries = computeLineDiff(left.join('\n'), 'new', EXACT);
    expect(entries).toHaveLength(65_601);
    expect(entries[65_599]).toMatchObject({ type: 'remove', content: 'line 65599' });
    expect(entries[65_600]).toMatchObject({ type: 'add', content: 'new' });
  });
});
