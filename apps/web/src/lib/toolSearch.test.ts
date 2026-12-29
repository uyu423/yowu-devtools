import { describe, expect, it } from 'vitest';
import { I18N } from '@/i18n';
import { getToolI18nKey, tools } from '@/tools';
import type { LocaleCode } from './constants';
import { searchTools } from './toolSearch';

const find = (query: string, locale: LocaleCode = 'en-US') => {
  const t = (key: string) =>
    key
      .split('.')
      .reduce<unknown>(
        (value, part) => (value as Record<string, unknown>)[part],
        I18N[locale]
      ) as string;
  return searchTools(query, t).map(({ id }) => id);
};
const locales = Object.keys(I18N) as LocaleCode[];

describe('searchTools', () => {
  it('returns all tools for a blank search', () => {
    expect(find('  ')).toEqual(tools.map(({ id }) => id));
  });

  it.each(locales)('finds every tool by its two names first in %s', (locale) => {
    const texts = I18N[locale].tool as unknown as Record<
      string,
      { title: string }
    >;
    for (const tool of tools) {
      expect(find(tool.title, locale)[0]).toBe(tool.id);
      expect(find(texts[getToolI18nKey(tool)].title, locale)[0]).toBe(tool.id);
    }
  });

  it.each([
    ['해시', 'hash'],
    ['비밀번호', 'password'],
    ['正規表現', 'regex'],
    ['时间戳', 'time'],
    ['contraseña', 'password'],
  ])('finds "%s" in whatever language the page is', (query, id) => {
    for (const locale of locales) expect(find(query, locale)[0]).toBe(id);
  });

  it.each([
    ['capital letters', 'BASE64', 'base64'],
    ['full width letters', 'ｊｓｏｎ', 'json'],
    ['a missing accent', 'contrasena', 'password'],
    ['a syllable that is not finished', '비밀버', 'password'],
    ['words in another order', 'generator uuid', 'uuid'],
    ['a description', 'side-by-side', 'diff'],
  ])('accepts %s', (_name, query, id) => {
    expect(find(query)[0]).toBe(id);
  });

  it('counts scattered letters only without a better match', () => {
    expect(find('pwgn')).toEqual(['password']);
    // The letters of "hash" also occur in order in other texts
    expect(find('hash').every((id) => ['hash', 'jwt-encoder'].includes(id))).toBe(
      true
    );
  });

  it('finds nothing for nonsense', () => {
    expect(find('zzzzqqq')).toEqual([]);
  });

  it.each(locales)('finds the words that the field suggests in %s', (locale) => {
    const [, words] = I18N[locale].toolSearch.example.split(/[:：]/);
    for (const word of words.split(/[,、]/)) {
      expect(find(word, locale), word).not.toEqual([]);
    }
  });
});
