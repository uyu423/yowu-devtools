import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { metaContent, parse, template } from '@/test/sitePages';
import {
  checkPairs,
  pairs,
  tokens as guide,
  type TokenValues,
} from '../../../../docs/design/contrast.mjs';
import { BACKGROUND_COLOR, THEME_COLOR } from '../../site-files';

// Vitest replaces the content of imported stylesheets, also with "?raw"
const css = readFileSync(join(import.meta.dirname, '../index.css'), 'utf8');

/** Colours between `start` and the next closing brace at the start of a line */
function colorsOf(start: string): Map<string, string> {
  const [, rest, ...more] = css.split(`\n${start} {\n`);
  expect(more, `blocks "${start}"`).toEqual([]);
  const lines = rest.slice(0, rest.indexOf('\n}')).split('\n');
  return new Map(
    lines.map((line) => {
      const match = /^ {2}--color-([a-z0-9-]+): (#[0-9a-f]{6});$/.exec(line);
      expect(match, line).not.toBeNull();
      return [match![1], match![2]];
    })
  );
}

const light = colorsOf('@theme static');
const dark = colorsOf('.dark');
const code: TokenValues = Object.fromEntries(
  [...light].map(([name, value]) => [name, [value, dark.get(name)!]])
);

it('keeps ads light: in dark mode their frames would get a white background', () => {
  expect(css).toContain('\n.adsbygoogle {\n  color-scheme: light;\n}\n');
});

describe('colour tokens in index.css', () => {
  it('have the values of the table in the design guide', () => {
    expect(Object.keys(guide)).toHaveLength(45);
    expect(code).toEqual(guide);
    expect([...dark.keys()]).toEqual([...light.keys()]);
  });

  it('have enough contrast in every pair the guide allows', () => {
    expect(pairs.length).toBeGreaterThanOrEqual(76);
    expect(checkPairs(code).filter((line) => !line.startsWith('ok'))).toEqual([]);
  });

  it('would fail the check with less contrast or without a token', () => {
    // gray-400 on white: 2.54
    expect(checkPairs({ ...code, muted: ['#9ca3af', '#b0b7c3'] })).toContain(
      'FAIL muted on surface: 2.54 / 7.27 (min 4.5)'
    );
    const withoutFocus = Object.fromEntries(
      Object.entries(code).filter(([name]) => name !== 'focus')
    );
    expect(checkPairs(withoutFocus)).toContain('MISSING focus / surface');
  });

  it('are the colours where variables cannot be used', () => {
    expect([BACKGROUND_COLOR, THEME_COLOR]).toEqual(code.canvas);
    expect(metaContent(parse(template), 'name="theme-color"')).toBe(THEME_COLOR);
  });

  it('are the only colours in it', () => {
    const [, afterTokens] = css.split('\n@theme {\n');
    expect(afterTokens).toContain('.adsbygoogle');
    expect(afterTokens.match(/#[0-9a-f]{3,8}\b|rgba?\(/gi)).toBeNull();
  });
});
