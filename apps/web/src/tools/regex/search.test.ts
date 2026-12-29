import { describe, expect, it, vi } from 'vitest';
import { I18N } from '@/i18n';
import { findFeatures } from './features';
import { buildHighlights } from './highlights';
import { getSupportedFlags, search, type SearchRequest } from './search';
import { DEFAULT_STATE, getSharedState, toSearchRequest } from './state';

const run = (
  pattern: string,
  flags: string,
  text: string,
  replacement: SearchRequest['replacement'] = null,
  supportedFlags = 'gimsuydv'
) => search({ pattern, flags, text, replacement }, supportedFlags);

const all = (text: string) => ({ text, replacesAll: true });

describe('search', () => {
  it('describes matches and groups by their positions', () => {
    expect(run('(?<k>\\w)=(?<v>\\d)?(x)?', 'g', 'a=1 b=')).toEqual({
      kind: 'found',
      matches: [
        {
          index: 0,
          length: 3,
          groups: [[0, 1], [2, 3], undefined],
          namedGroups: [
            ['k', [0, 1]],
            ['v', [2, 3]],
          ],
        },
        {
          index: 4,
          length: 2,
          groups: [[4, 5], undefined, undefined],
          namedGroups: [['k', [4, 5]]],
        },
      ],
      isResultTooLong: false,
    });
  });

  it('sends the texts of groups if the browser has no d flag', () => {
    expect(run('(?<k>a)(b)?', 'd', 'ca', null, 'g')).toMatchObject({
      matches: [
        {
          index: 1,
          length: 1,
          groups: ['a', undefined],
          namedGroups: [['k', 'a']],
        },
      ],
    });
  });

  it('does not search an empty text, nor check the pattern for it', () => {
    expect(run('(', 'g', '', all('x'))).toEqual({
      kind: 'found',
      matches: [],
      isResultTooLong: false,
    });
  });

  it('replaces every match, also those after the first 1000', () => {
    const outcome = run('a', 'g', 'a'.repeat(1500), all('b'));
    expect(outcome).toMatchObject({ replaced: 'b'.repeat(1500) });
    expect(outcome.kind === 'found' && outcome.matches.length).toBe(1000);
  });

  it('keeps the result for a text of several MB', () => {
    const text = 'ab'.repeat(3_000_000);
    const outcome = run('^a', '', text, all('xy'));
    expect(outcome.kind === 'found' && outcome.replaced?.length).toBe(
      text.length + 1
    );
  });

  it.each([
    ['than the page can show', 5_000],
    ['than a string can be', 40_000],
  ])('leaves out a result that is longer %s', (_, length) => {
    // $' stands for the rest of the text: n characters become n * (n - 1) / 2
    const outcome = run('a', '', 'a'.repeat(length), all("$'"));
    expect(outcome).toMatchObject({
      kind: 'found',
      replaced: undefined,
      isResultTooLong: true,
      matches: [{ index: 0, length: 1 }],
    });
  });

  it('asks the browser for the flags it knows', () => {
    expect(getSupportedFlags()).toBe('gimsuydv');
    vi.stubGlobal(
      'RegExp',
      vi.fn(function (_: string, flag: string) {
        if (flag === 'v') throw new SyntaxError();
      })
    );
    expect(getSupportedFlags()).toBe('gimsuyd');
  });
});

describe('findFeatures', () => {
  it('has the texts of every feature in every language', () => {
    const everything =
      '^\\d\\D\\w\\W\\s\\S\\.\\n\\t\\r\\b\\B* + ? {1} {1,} {1,2} *? +? ??' +
      '(a)(?:a)(?<n>a)(?=a)(?!a)(?<=a)(?<!a)\\1\\k<n>[a][^a][a-z]' +
      '\\u0041\\u{41}\\p{L}\\P{L}$';
    const groups = findFeatures(everything, 'gimsuydv');
    expect(groups.map(({ features }) => features.length)).toEqual([
      10, 9, 4, 9, 3, 4, 8,
    ]);
    for (const { tool } of Object.values(I18N)) {
      const texts = tool.regex as Record<string, string>;
      for (const { category, features } of groups) {
        const keys = [`spec${category}`, `spec${category}Desc`].concat(
          features.flatMap((name) =>
            ['Name', 'Desc', 'Example'].map((part) => `pattern${name}${part}`)
          )
        );
        expect(keys.filter((key) => !texts[key])).toEqual([]);
      }
    }
  });

  it('finds nothing in white space, whatever the flags', () => {
    expect(findFeatures(' ', 'g')).toEqual([]);
  });
});

describe('buildHighlights', () => {
  const YELLOW = 'bg-match';
  const match = { index: 1, length: 3, namedGroups: [] };

  it('marks groups only for the selected match', () => {
    const matches = [{ ...match, groups: [[2, 3] as [number, number]] }];
    expect(buildHighlights(matches, undefined)).toEqual([
      { from: 1, to: 4, className: YELLOW },
    ]);
    expect(buildHighlights(matches, 0)).toEqual([
      { from: 1, to: 2, className: YELLOW },
      {
        from: 2,
        to: 3,
        className: 'font-semibold bg-mark-1',
      },
      { from: 3, to: 4, className: YELLOW },
    ]);
  });

  it('gives 8 groups their own colours and starts again after them', () => {
    const groups = Array.from({ length: 9 }, (_, i): [number, number] => [i, i + 1]);
    const highlights = buildHighlights(
      [{ index: 0, length: 9, namedGroups: [], groups }],
      0
    );
    const colors = highlights.map(({ className }) => className);
    expect(new Set(colors).size).toBe(8);
    expect(colors[8]).toBe(colors[0]);
  });

  it('marks the whole match if the positions of groups are unknown', () => {
    expect(buildHighlights([{ ...match, groups: ['b'] }], 0)).toEqual([
      { from: 1, to: 4, className: YELLOW },
    ]);
  });
});

describe('state', () => {
  it('becomes a request with the flags that are on', () => {
    const state = {
      ...DEFAULT_STATE,
      pattern: 'a',
      text: 'b',
      flags: { ...DEFAULT_STATE.flags, v: true, g: true },
    };
    expect(toSearchRequest(state)).toEqual({
      pattern: 'a',
      text: 'b',
      flags: 'gv',
      replacement: null,
    });
    expect(
      toSearchRequest({ ...state, replacementEnabled: true, replacement: 'c' })
    ).toMatchObject({ replacement: { text: 'c', replacesAll: false } });
    expect(toSearchRequest(DEFAULT_STATE)).toBeNull();
  });

  it('is shared without the selected match', () => {
    expect(getSharedState({ ...DEFAULT_STATE, selectedMatchIndex: 1 })).toEqual(
      DEFAULT_STATE
    );
  });
});
