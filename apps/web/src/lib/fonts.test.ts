import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { enUS } from '@/i18n/en-US';
import { esES } from '@/i18n/es-ES';
import { jaJP } from '@/i18n/ja-JP';
import { koKR } from '@/i18n/ko-KR';
import { zhCN } from '@/i18n/zh-CN';

const src = join(import.meta.dirname, '..');
const folder = join(src, 'assets/fonts');
// Vitest replaces the content of imported stylesheets, also with "?raw"
const css = readFileSync(join(src, 'fonts.css'), 'utf8');

interface Rule {
  family: string;
  file: string;
  ranges: [number, number][];
}

const rules: Rule[] = css
  .split('@font-face')
  .slice(1)
  .map((block) => ({
    family: /font-family: '([^']+)'/.exec(block)![1],
    file: /url\('\.\/assets\/fonts\/([^']+)'\)/.exec(block)![1],
    ranges: /unicode-range: ([^;]+);/
      .exec(block)![1]
      .split(', ')
      .map((range) => {
        const [, from, to = from] =
          /^U\+([0-9A-F]+)(?:-([0-9A-F]+))?$/.exec(range)!;
        return [parseInt(from, 16), parseInt(to, 16)];
      }),
  }));

/** In the order of --font-sans */
const FAMILIES = ['NanumSquareNeo', 'Pretendard'];

/** The slice the browser loads: of the first family, the last rule that fits */
function sliceOf(code: number): string | undefined {
  for (const family of FAMILIES) {
    // A copy in reverse: findLast() needs a newer "lib" than the app has
    const rule = [...rules]
      .reverse()
      .find(
        (rule) =>
          rule.family === family &&
          rule.ranges.some(([from, to]) => code >= from && code <= to)
      );
    if (rule) return rule.file;
  }
}

function textsOf(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  return Object.values(value as object).flatMap(textsOf);
}

const codesOf = (locale: object) =>
  new Set(Array.from(textsOf(locale).join(''), (c) => c.codePointAt(0)!));

/** Latin, Hangul and kana, with the marks that belong to kana only */
const COVERED =
  /[\p{Script=Latin}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}ー]/u;

describe('slices of the fonts', () => {
  it('has a rule for every file and a file for every rule', () => {
    const files = readdirSync(folder).filter((name) => name.endsWith('.woff2'));
    expect(files.length).toBeGreaterThan(0);
    expect(rules.map((rule) => rule.file).sort()).toEqual(files.sort());
  });

  it('use the families of --font-sans, in its order', () => {
    const index = readFileSync(join(src, 'index.css'), 'utf8');
    expect(index).toMatch(/--font-sans:\s+'NanumSquareNeo', 'Pretendard',/);
    expect(new Set(rules.map((rule) => rule.family))).toEqual(
      new Set(FAMILIES)
    );
  });

  it('cover the Latin, Hangul and kana of all texts', () => {
    const codes = [enUS, koKR, jaJP, zhCN, esES].flatMap((locale) => [
      ...codesOf(locale),
    ]);
    const missing = [...new Set(codes)]
      .map((code) => String.fromCodePoint(code))
      .filter((c) => COVERED.test(c) && !sliceOf(c.codePointAt(0)!));
    expect(missing).toEqual([]);
  });

  // Decimal kB. Han characters are in no slice: the system has them
  it.each([
    ['English', enUS, 60],
    ['Korean', koKR, 180],
    ['Japanese', jaJP, 130],
  ])('keeps the download for %s texts small', (_, locale, budget) => {
    const files = new Set([...codesOf(locale)].map(sliceOf));
    files.delete(undefined);
    const bytes = [...files].reduce(
      (sum, file) => sum + statSync(join(folder, file!)).size,
      0
    );
    expect(bytes, [...files].join(', ')).toBeLessThanOrEqual(budget * 1000);
  });
});
