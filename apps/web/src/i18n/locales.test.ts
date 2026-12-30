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

const builds = import.meta.glob<string>('../../{site-files,vite-plugin-generate-routes}.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * Keys that the code puts together at run time. Add a new such group here.
 * `*` stands for any text within one part. `?` stands for a name that the code
 * writes somewhere else, as a string or as `object.name`, so that a key of these
 * groups is still reported once nothing names it.
 */
const BUILT_AT_RUN_TIME = [
  'meta.*.*',
  'toolCategory.*',
  'toolSummary.*',
  'tool.*.title',
  'tool.*.description',
  'homepage.?',
  'shareModal.secretKind.*',
  'common.studio.corner.*',
  'common.aspectRatio.*',
  'common.resizeMode.*',
  'common.quality.*',
  'common.imageFormat.*',
  'common.videoFormat.*',
  'common.videoQuality.*Desc',
  'tool.apiBurstTest.?',
  'tool.apiBurstTest.body.*',
  'tool.apiBurstTest.bodyHandling.*',
  'tool.apiBurstTest.errors.*',
  'tool.apiBurstTest.mode.*',
  'tool.apiBurstTest.networkTiming.?',
  'tool.apiBurstTest.rateLimit.*',
  'tool.apiBurstTest.results.?',
  'tool.apiBurstTest.tooltip.?',
  'tool.apiDiff.domain*',
  'tool.apiDiff.tabs.*',
  'tool.apiDiff.validation.?',
  'tool.apiTester.?',
  'tool.apiTester.extension*',
  'tool.cron.?',
  'tool.cron.fieldDescription.*',
  'tool.curl.warning.*',
  'tool.hash.?',
  'tool.imageStudio.?',
  'tool.imageStudio.*.title',
  'tool.regex.?',
  'tool.regex.spec*',
  'tool.regex.pattern*',
  'tool.stringLength.?',
  'tool.time.?',
  'tool.urlParser.?',
  'tool.videoStudio.?',
  'tool.videoStudio.*.title',
];

it('has no key that nothing reads', () => {
  const code = [...Object.values(sources), ...Object.values(builds)].join('\n');
  const matches = (pattern: RegExp) => [...code.matchAll(pattern)].map((match) => match[1]);
  const strings = new Set(matches(/['"`]([\w.-]+)(?=['"`])/g));
  const properties = new Set(matches(/\.(\w+)/g));
  const built = BUILT_AT_RUN_TIME.map(
    (key) =>
      new RegExp(`^${key.replaceAll('.', '\\.').replaceAll('*', '[^.]*').replace('?', '(.+)')}$`)
  );
  const isRead = (key: string) =>
    strings.has(key) ||
    built.some((pattern) => {
      const match = pattern.exec(key);
      return match && (match[1] === undefined || strings.has(match[1]) || properties.has(match[1]));
    });
  expect([...english.keys()].filter((key) => !isRead(key))).toEqual([]);
});

it('has a text for every key used in the code', () => {
  const used = Object.entries(sources).flatMap(([file, code]) =>
    [...code.matchAll(/\bt\(\s*'([\w.-]+)'\s*,?\s*\)/g)].map(([, key]) => ({ file, key }))
  );
  expect(used.length).toBeGreaterThan(1000);
  expect(used.filter(({ key }) => !english.has(key))).toEqual([]);
});
