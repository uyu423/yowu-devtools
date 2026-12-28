import { describe, expect, it } from 'vitest';
import { I18N } from '.';

/** All texts of a locale by their dotted key */
function flatten(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([key, child]) =>
    flatten(child, path ? `${path}.${key}` : key)
  );
}
const placeholders = (text: string) => (text.match(/\{+\w+\}+/g) ?? []).sort();

const english = new Map(flatten(I18N['en-US']));
const sources = import.meta.glob<string>(
  ['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}', '!../test/**', '!./**'],
  { query: '?raw', import: 'default', eager: true }
);

describe.each(Object.entries(I18N))('%s', (_locale, resource) => {
  const texts = new Map(flatten(resource));

  it('has the same keys as en-US', () => {
    expect([...texts.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it('has the same placeholders as en-US', () => {
    const different = [...texts].filter(
      ([key, text]) =>
        placeholders(text).join() !== placeholders(english.get(key) ?? '').join()
    );
    expect(different).toEqual([]);
  });
});

it('has a text for every key used in the code', () => {
  const used = Object.entries(sources).flatMap(([file, code]) =>
    [...code.matchAll(/\bt\(\s*'([\w.-]+)'\s*,?\s*\)/g)].map(([, key]) => ({ file, key }))
  );
  expect(used.length).toBeGreaterThan(1000);
  expect(used.filter(({ key }) => !english.has(key))).toEqual([]);
});
