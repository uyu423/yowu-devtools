import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import type { ComponentType } from 'react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { ResizeSettings } from '@/components/studio/ResizeSettings';
import { I18N } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import { parseCurl } from '@/lib/curl/parseCurl';
import { digestBytes,encodeDigest, type HashAlgorithm } from '@/lib/hash';
import { createKeyValueItem } from '@/lib/http/editableRequest';
import { base64UrlDecode, verifyJwtSignature } from '@/lib/jwtUtils';
import { buildToolStateKey } from '@/lib/storageKeys';
import type { ToolHelp } from '@/lib/toolInfo';
import { leavePage } from '@/test/leavePage';
import { definitionOf } from '@/test/loadTools';
import { stubRegexWorker } from '@/test/regexWorker';
import { renderApp } from '@/test/renderApp';
import { calculateLatencyMetrics } from '@/tools/api-burst-test/core/metrics';
import { HARD_LIMITS } from '@/tools/api-burst-test/limits';
import {
  findDifferentFields,
  formatDiffValue,
} from '@/tools/api-diff/utils/comparison';
import type { ApiTesterState } from '@/tools/api-tester/types';
import { toCurlCommand } from '@/tools/api-tester/utils';
import { base64Tool } from '@/tools/base64';
import { cronTool } from '@/tools/cron';
import { createUnifiedDiff, normalizeText } from '@/tools/diff/textDiff';
import {
  MAX_FILE_SIZE as MAX_IMAGE_SIZE,
  MAX_SIZE,
} from '@/tools/image-studio/constants';
import { buildOutputFileName } from '@/tools/image-studio/formats';
import { DEFAULT_STATE as IMAGE_STATE } from '@/tools/image-studio/state';
import { jsonTool } from '@/tools/json';
import { jwtDecoderTool } from '@/tools/jwt-decoder';
import { jwtEncoderTool } from '@/tools/jwt-encoder';
import { passwordTool } from '@/tools/password';
import { propertiesYamlTool } from '@/tools/properties-yaml';
import {
  convert as convertProperties,
  type Conversion,
  type Direction,
} from '@/tools/properties-yaml/convert';
import { regexTool } from '@/tools/regex';
import { TIME_LIMIT_MS } from '@/tools/regex/searchClient';
import { sqlTool } from '@/tools/sql';
import { processSql, type SqlRequest } from '@/tools/sql/process';
import { stringLengthTool } from '@/tools/string-length';
import { timeTool } from '@/tools/time';
import { urlTool } from '@/tools/url';
import { urlParserTool } from '@/tools/url-parser';
import { uuidTool } from '@/tools/uuid';
import { videoStudioTool } from '@/tools/video-studio';
import { MAX_FILE_SIZE as MAX_VIDEO_SIZE } from '@/tools/video-studio/constants';
import { parseTime } from '@/tools/video-studio/time';
import { convert } from '@/tools/yaml/convert';
import type { ToolKey } from '../staticPages';
import { TOOL_HELP } from '.';

vi.mock('@uiw/react-codemirror', () => ({
  default: (props: { value: string; onChange: (value: string) => void }) => (
    <textarea
      value={props.value}
      onChange={(event) => props.onChange(event.target.value)}
    />
  ),
}));

const KEYS = Object.keys(TOOL_HELP) as ToolKey[];
const LOCALES = Object.keys(I18N) as LocaleCode[];
/** Examples whose labels are not all names of fields in the tool */
const OWN_LABELS: Partial<Record<ToolKey, number>> = {
  json: 1, // Compares two texts
  uuid: 0, // Reads the time from an ID
  password: 0, // Compares three kinds of passwords
  apiTester: 0, // Names the fields that have no label
  imageStudio: 0, // Compares the file before and after
  apiBurstTest: 0, // Calculates with five response times
};
/** Help that also answers what people type into a search engine */
const MORE_QUESTIONS: Partial<Record<ToolKey, number>> = {
  time: 7, // Unix time to ISO 8601 and back
  sql: 6, // How the log restoration was checked
  propertiesYaml: 6, // How the conversion was checked
};
const english = (key: ToolKey) => TOOL_HELP[key]!['en-US'];
const valuesOf = (key: ToolKey, example = 0) =>
  english(key).examples[example].values.map(([, value]) => value);
/** All texts in a part of a locale file */
const textsIn = (part: unknown): string[] =>
  typeof part === 'string' ? [part] : Object.values(part!).flatMap(textsIn);
const textsOf = ({ about, steps, examples, questions }: ToolHelp) => [
  about,
  ...steps,
  ...examples.map(({ text }) => text),
  ...questions.map(({ answer }) => answer),
];

describe.each(KEYS)('help for %s', (key) => {
  it('has the same content and the same example values in every language', () => {
    const shape = ({ steps, examples, questions }: ToolHelp) => ({
      steps: steps.length,
      questions: questions.length,
      examples: examples.map(({ values }) => values.map(([, value]) => value)),
    });
    const { steps, examples, questions } = english(key);
    expect(steps.length).toBeGreaterThanOrEqual(2);
    expect(steps.length).toBeLessThanOrEqual(4);
    expect(examples.length).toBeGreaterThanOrEqual(1);
    expect(questions.length).toBeGreaterThanOrEqual(3);
    expect(questions.length).toBeLessThanOrEqual(MORE_QUESTIONS[key] ?? 5);
    for (const locale of LOCALES) {
      const help = TOOL_HELP[key]![locale];
      expect(shape(help), locale).toEqual(shape(english(key)));
      if (locale !== 'en-US') {
        const untranslated = textsOf(help).filter((text) =>
          textsOf(english(key)).includes(text)
        );
        expect(untranslated, locale).toEqual([]);
      }
    }
  });

  it('names buttons and fields as the tool does', () => {
    const quotes: Record<LocaleCode, RegExp> = {
      'en-US': /“([^”]+)”/g,
      'ko-KR': /‘([^’]+)’/g,
      'ja-JP': /「([^」]+)」/g,
      'zh-CN': /“([^”]+)”/g,
      'es-ES': /«([^»]+)»/g,
    };
    for (const locale of LOCALES) {
      const { common, shareModal, tool } = I18N[locale];
      const shown = [common, shareModal, tool[key]].flatMap(textsIn);
      if (key === 'apiDiff') {
        // From CorsModal and AllowedOrigins, which it shares with API Tester
        const { corsRetryWithExtension, corsAllowedOrigins } = tool.apiTester;
        shown.push(corsRetryWithExtension, corsAllowedOrigins);
      }
      const help = TOOL_HELP[key]![locale];
      const quoted = textsOf(help).flatMap((text) =>
        [...text.matchAll(quotes[locale])].map(([, name]) => name)
      );
      expect(quoted.length).toBeGreaterThan(3);
      const labels = help.examples
        .filter((_, index) => index !== OWN_LABELS[key])
        .flatMap(({ values }) => values.map(([label]) => label));
      const unknown = [...quoted, ...labels].filter(
        (name) => !shown.includes(name)
      );
      expect(unknown, locale).toEqual([]);
    }
  });

  it('says the same about privacy as the home page', () => {
    for (const locale of LOCALES) {
      const { answer } = TOOL_HELP[key]![locale].questions.at(-1)!;
      const { heroDescription } = I18N[locale].homepage;
      const [sentence] = /^.*?[.。]/.exec(answer)!;
      expect(heroDescription, locale).toContain(sentence);
      expect(answer).toContain('Google Analytics');
      expect(answer).toContain('Google AdSense');
    }
  });
});

describe('time', () => {
  const [epoch, iso] = [0, 1];
  const enter = (field: number, value: string) =>
    fireEvent.change(screen.getAllByRole('textbox')[field], {
      target: { value },
    });
  const selectSeconds = () =>
    fireEvent.click(screen.getByRole('radio', { name: /^seconds/ }));
  /** The result with this label; time zones also have an abbreviation */
  const result = (label: string) =>
    screen
      .getAllByText(
        (text) => text === label || text.startsWith(`${label} (`),
        { selector: 'span' }
      )
      .map((span) => span.nextElementSibling?.textContent)
      .find(Boolean);

  it.each([
    ['timestamp', 0, epoch],
    ['date', 1, iso],
  ])('shows the results of the example with a %s', (_, index, field) => {
    const [[, input], ...results] = english('time').examples[index].values;
    renderApp(<timeTool.Component />);
    selectSeconds();
    enter(field, input);
    expect(results.length).toBeGreaterThan(1);
    for (const [label, value] of results) {
      expect(result(label), label).toBe(value);
    }
  });

  it('converts between Unix time and ISO 8601 as the code in the answers does', () => {
    for (const locale of LOCALES) {
      const [toIso, toEpoch] = TOOL_HELP.time![locale].questions;

      // The JavaScript of the text, with the numbers and dates it names
      const [, seconds, factor] =
        /new Date\((\d+) \* (\d+)\)\.toISOString\(\)/.exec(toIso.answer)!;
      const iso = new Date(Number(seconds) * Number(factor)).toISOString();
      expect(iso, locale).toBe('2023-11-14T22:13:20.000Z');
      expect(toIso.answer, locale).toContain(iso);
      // Java, Kotlin and the shell leave out the milliseconds
      expect(toIso.answer, locale).toContain('2023-11-14T22:13:20Z');

      const [, date, divisor] = /Date\.parse\('([^']+)'\) \/ (\d+)/.exec(
        toEpoch.answer
      )!;
      expect(Date.parse(date) / Number(divisor), locale).toBe(1700000000);
      expect(date, locale).toBe('2023-11-14T22:13:20Z');
      expect(toEpoch.answer, locale).toContain('1700000000');
    }
  });

  it('gives the direct answers as the tool behaves', () => {
    renderApp(<timeTool.Component />);
    selectSeconds();
    enter(epoch, '1700000000');
    expect(result('UTC')).toBe('2023-11-14T22:13:20.000Z');
    enter(iso, '2023-11-14T22:13:20Z');
    expect(result('Unix (seconds)')).toBe('1700000000');
    expect(screen.getAllByRole<HTMLInputElement>('textbox')[epoch].value).toBe(
      '1700000000'
    );
  });

  it('answers the questions as the tool behaves', () => {
    vi.stubEnv('TZ', 'America/New_York');
    try {
      renderApp(<timeTool.Component />);
      // Seconds read as milliseconds, which is the default
      enter(epoch, '1700000000');
      expect(result('UTC')).toMatch(/^1970-01-/);

      selectSeconds();
      for (const [seconds, utc] of [
        ['1000000000', '2001-09-09T01:46:40.000Z'],
        ['9999999999', '2286-11-20T17:46:39.000Z'],
        ['2147483647', '2038-01-19T03:14:07.000Z'],
        ['2147483648', '2038-01-19T03:14:08.000Z'],
        ['-2147483648', '1901-12-13T20:45:52.000Z'],
      ]) {
        enter(epoch, seconds);
        expect(result('UTC')).toBe(utc);
      }

      enter(iso, '2024-01-01T00:00:00');
      expect(result('UTC')).toBe('2024-01-01T05:00:00.000Z');
      enter(iso, '2024-01-01');
      expect(result('UTC')).toBe('2024-01-01T00:00:00.000Z');
      const field = screen.getAllByRole<HTMLInputElement>('textbox')[iso];
      fireEvent.click(screen.getByRole('button', { name: 'UTC' }));
      expect(field.value).toBe('2024-01-01T00:00:00.000Z');
      fireEvent.click(screen.getByRole('button', { name: 'Local' }));
      expect(field.value).toBe('2023-12-31T19:00:00-05:00');
      expect(result('Unix (seconds)')).toBe('1704067200');
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

function seed(toolId: string, state: object) {
  localStorage.setItem(
    buildToolStateKey(toolId),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

/** Opens a tool with this state; again and again in one test, if needed */
function open(tool: { Component: ComponentType }, state: object) {
  cleanup();
  seed(definitionOf(tool).id, state);
  return renderApp(<tool.Component />);
}

/** Text in the second editor, which shows the result */
const output = () =>
  screen.getAllByRole<HTMLTextAreaElement>('textbox')[1].value;

describe('json', () => {
  /** Text shown for the input, or null if it is not valid */
  function format(input: string, viewMode: 'pretty' | 'minified', extra = {}) {
    open(jsonTool, { input, viewMode, ...extra });
    const output = document.querySelector('pre')?.textContent ?? null;
    expect(screen.queryByText('JSON parsing failed') === null).toBe(
      output !== null
    );
    return output;
  }

  it('shows the results of the examples', () => {
    const [formatted, broken] = english('json').examples;
    const [[, compact], [, pretty]] = formatted.values;
    expect(format(compact, 'pretty')).toBe(pretty);
    expect(format(pretty, 'minified')).toBe(compact);

    const [[, wrong], [, corrected]] = broken.values;
    expect(format(wrong, 'minified')).toBeNull();
    expect(format(corrected, 'minified')).toBe(corrected);
  });

  it('answers the questions as the tool behaves', () => {
    for (const invalid of [
      "{'a':1}",
      '{a:1}',
      '[1] // comment',
      '[undefined]',
      '[NaN]',
    ]) {
      expect(format(invalid, 'minified'), invalid).toBeNull();
    }
    for (const [input, output] of [
      ['[9007199254740991]', '[9007199254740991]'],
      ['[9007199254740993]', '[9007199254740993]'],
      ['[0.12345678901234567890]', '[0.12345678901234567890]'],
      ['[1e400]', '[1e400]'],
      ['["9007199254740993"]', '["9007199254740993"]'],
      ['[1.0]', '[1]'],
      ['["\\u00e9"]', '["é"]'],
      ['{"a":1,"a":2}', '{"a":2}'],
      ['{"b":1,"2":2}', '{"2":2,"b":1}'],
    ]) {
      expect(format(input, 'minified')).toBe(output);
    }
    expect(
      format('{"b":{"d":1,"c":2},"a":3}', 'minified', { sortKeys: true })
    ).toBe('{"a":3,"b":{"c":2,"d":1}}');
  });
});

describe('url', () => {
  it.each([
    ['encode', false, 0],
    ['decode', true, 1],
  ])('%ss the example', (mode, plusForSpace, example) => {
    const [input, result] = valuesOf('url', example);
    open(urlTool, { input, mode, plusForSpace });
    expect(output()).toBe(result);
  });

  it('answers the questions as the tool behaves', () => {
    for (const [mode, input, result] of [
      ['encode', 'https://', 'https%3A%2F%2F'],
      ['encode', ':/?&=#', '%3A%2F%3F%26%3D%23'],
      ['encode', '+%', '%2B%25'],
      ['encode', '%20', '%2520'],
      ['decode', '100%', ''],
      ['decode', 'caf%E9', ''],
    ]) {
      open(urlTool, { input, mode, plusForSpace: false });
      expect(output()).toBe(result);
      expect(screen.queryByText('Decoding failed') === null).toBe(!!result);
    }
  });
});

describe('base64', () => {
  const [[text, encoded], [symbols, urlSafeResult]] = [
    valuesOf('base64', 0),
    valuesOf('base64', 1),
  ];

  it('shows the results of the examples and questions', () => {
    for (const [mode, urlSafe, input, result] of [
      ['encode', false, text, encoded],
      ['decode', false, encoded, text],
      ['encode', true, symbols, urlSafeResult],
      ['encode', false, symbols, 'Pz8/Pj4+Pw=='],
      ['decode', false, urlSafeResult, ''],
      ['decode', false, 'SGVsbG8s\nIFdvcmxkIQ==', text],
      // The first bytes of a PNG file
      ['decode', false, 'iVBORw==', '\ufffdPNG'],
    ] as const) {
      open(base64Tool, { input, mode, urlSafe });
      expect(output()).toBe(result);
      expect(screen.queryByText('Base64 conversion failed') === null).toBe(
        !!result
      );
    }
  });
});

describe('yaml', () => {
  const toJson = (source: string) =>
    JSON.parse(convert({ source, direction: 'yaml2json', indent: 2 }));

  it('converts the example', () => {
    const [source, result] = valuesOf('yaml');
    expect(convert({ source, direction: 'yaml2json', indent: 2 })).toBe(result);
  });

  it('answers the questions as the tool behaves', () => {
    expect(toJson('[yes, no, on, off, true, false]')).toEqual([
      'yes',
      'no',
      'on',
      'off',
      true,
      false,
    ]);
    expect(toJson('[1.10, 007, "1.10", 2024-01-01]')).toEqual([
      1.1,
      7,
      '1.10',
      '2024-01-01',
    ]);
    expect(toJson('a: &x {b: 1}\nc: *x\nd:\n  <<: *x')).toEqual({
      a: { b: 1 },
      c: { b: 1 },
      d: { '<<': { b: 1 } },
    });
    for (const broken of [
      'a:\n\tb: 1',
      'a: 1\n b: 2',
      'a: b: c',
      'a: 1\n---\nb: 2',
    ]) {
      expect(() => toJson(broken), broken).toThrow();
    }
  });
});

describe('sql', () => {
  const run = (state: object) => {
    const { statements, problem } = processSql({
      ...sqlTool.defaultState!,
      ...state,
    } as SqlRequest);
    return problem?.code ?? statements;
  };
  const restore = (values: string, sql = 'select ?, ?') =>
    run({
      mode: 'restore',
      source: `==>  Preparing: ${sql}\n==> Parameters: ${values}`,
    });

  it('shows the results of the examples', () => {
    const [log, restored] = valuesOf('sql', 0);
    const [mapperSql, formatted] = valuesOf('sql', 1);
    expect(run({ mode: 'restore', source: log })).toEqual([
      { sql: restored, line: 1, warnings: [] },
    ]);
    expect(run({ source: mapperSql })).toEqual([
      { sql: formatted, line: 1, warnings: [] },
    ]);
    const [hibernate, fromHibernate] = valuesOf('sql', 2);
    expect(run({ mode: 'restore', source: hibernate })).toEqual([
      { sql: fromHibernate, line: 1, warnings: [] },
    ]);
  });

  it('answers the questions as the tool behaves', () => {
    expect(restore('a(String), b(String), 1(Long)')).toMatchObject([
      { warnings: [] },
    ]);
    expect(restore('a(String), b(String), c(String)')).toMatchObject([
      { warnings: [{ code: 'ambiguousValues' }] },
    ]);
    expect(run({ source: '<if test="a">select 1</if>' })).toBe('xmlTags');
    expect(run({ source: 'select (1' })).toBe('syntax');
  });
});

describe('properties-yaml', () => {
  const run = (source: string, direction: Direction) =>
    convertProperties({
      ...propertiesYamlTool.defaultState!,
      source,
      direction,
    } as Conversion);

  it('converts the examples', () => {
    const [properties, yaml] = valuesOf('propertiesYaml', 0);
    const [looseYaml, read] = valuesOf('propertiesYaml', 1);
    expect(run(properties, 'properties2yaml').output).toBe(`${yaml}\n`);
    expect(run(yaml, 'yaml2properties').output).toBe(`${properties}\n`);
    expect(run(looseYaml, 'yaml2properties').output).toBe(`${read}\n`);
  });

  it('answers the questions as the tool behaves', () => {
    const lossy = run('a: &x [1]\nb: *x\nc: {}\nd: []\n\ne: on', 'yaml2properties');
    expect(lossy.output).toBe('a[0]=1\nb[0]=1\nc=\nd=\ne=true\n');
    expect(lossy.warnings.map(({ code }) => code)).toEqual([
      'aliasExpanded',
      'emptyMap',
      'emptyList',
      'versionsDiffer',
    ]);
    expect(run('a[1]=x', 'properties2yaml').output).toBe('a:\n  "[1]": x\n');
    // The option is on, and comments stay readable
    expect(run('# é\na: 한', 'yaml2properties').output).toBe('# é\na=\\uD55C\n');
  });
});

describe('diff', () => {
  const NOTHING = { ignoreWhitespace: false, ignoreCase: false };
  const SPACES = { ...NOTHING, ignoreWhitespace: true };

  it('creates the patch of the example', () => {
    const [left, right, patch] = valuesOf('diff');
    expect(createUnifiedDiff(left, right, NOTHING, 3)).toBe(patch);
  });

  it('answers the questions as the tool behaves', () => {
    const same = (left: string, right: string) =>
      normalizeText(left, SPACES) === normalizeText(right, SPACES);
    expect(same('a = 1', 'a=1')).toBe(true);
    expect(same('a\tb', 'a b')).toBe(true);
    expect(same('a\n\nb', 'a\nb')).toBe(false);
    expect(createUnifiedDiff('a = 1\n', 'a=1\n', SPACES, 3)).toBe('');
  });
});

describe('string-length', () => {
  const count = (label: string) =>
    screen.getByText(label).previousElementSibling!.textContent;

  it('shows the counts of the example', () => {
    const [[, input], ...counts] = english('stringLength').examples[0].values;
    open(stringLengthTool, { input });
    expect(counts).toHaveLength(5);
    for (const [label, value] of counts) {
      expect(count(label).replace('B', ''), label).toBe(value);
    }
  });

  it('answers the questions as the tool behaves', () => {
    expect('👍🏽'.length).toBe(4);
    for (const [input, characters, words, lines, bytes] of [
      ['👍🏽', '1', '1', '1', '8B'],
      ['日本語です。', '6', '1', '1', '18B'],
      ['ñ\n', '2', '1', '2', '3B'],
    ]) {
      open(stringLengthTool, { input });
      expect(count('Characters')).toBe(characters);
      expect(count('Words')).toBe(words);
      expect(count('Lines')).toBe(lines);
      expect(count('Bytes (UTF-8)')).toBe(bytes);
    }
  });
});

describe('url-parser', () => {
  const part = (label: string) =>
    screen.queryByText(`${label}:`)?.nextElementSibling?.textContent;
  /** The table as text; "Encoded" below a value is not a part of it */
  const parameters = () =>
    screen
      .queryAllByRole<HTMLTableRowElement>('row')
      .slice(1)
      .map(({ cells }) => [
        cells[0].textContent,
        cells[1].querySelector('.font-mono')!.textContent,
      ])
      .map((cells) => cells.join(' = '))
      .join('\n');

  it('takes the address of the example apart', () => {
    const [[, input], ...parts] = english('urlParser').examples[0].values;
    open(urlParserTool, { input });
    for (const [label, value] of parts) {
      expect(label === 'Parameters' ? parameters() : part(label)).toBe(value);
    }
  });

  it('answers the questions as the tool behaves', () => {
    open(urlParserTool, { input: 'example.com/?a=1' });
    expect(part('Protocol')).toBe('https');
    expect(parameters()).toBe('a = 1');
    open(urlParserTool, { input: '?a=1&b=%2B' });
    expect(parameters()).toBe('a = 1\nb = +');
    open(urlParserTool, { input: 'https://user:secret@example.com:443/' });
    expect(part('Host')).toBe('example.com');
    expect(screen.queryByText(/secret/, { ignore: 'textarea' })).toBeNull();
  });
});

describe('cron', () => {
  /** The first dates on which the expression runs after a time, both in UTC */
  function nextRuns(expression: string, from: string, spec = 'auto') {
    const fromDateTime = from.replace(' ', 'T');
    open(cronTool, { expression, spec, timezone: 'utc', fromDateTime });
    return screen
      .queryAllByText(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/)
      .map(({ textContent }) => textContent);
  }

  it.each([0, 1])('lists the dates of example %i', (example) => {
    const [expression, from, dates] = valuesOf('cron', example);
    expect(nextRuns(expression, from, 'unix').slice(0, 3).join('\n')).toBe(
      dates
    );
  });

  it('answers the questions as the tool behaves', () => {
    // Thursday; the next Sunday is the 4th and the next Monday the 5th
    const from = '2026-01-01 00:01';
    const first = (expression: string, spec: string) =>
      nextRuns(expression, from, spec)[0]?.slice(0, 10);

    expect(
      nextRuns('*/40 * * * *', from)
        .slice(0, 3)
        .map((date) => date!.slice(11, 16))
    ).toEqual(['00:40', '01:00', '01:40']);
    for (const spec of ['unix', 'k8s', 'jenkins']) {
      expect(first('0 0 * * 0', spec), spec).toBe('2026-01-04');
      expect(first('0 0 * * 7', spec), spec).toBe(
        spec === 'k8s' ? undefined : '2026-01-04'
      );
      expect(first('0 0 * * 1', spec), spec).toBe('2026-01-05');
      // The Jenkins grammar has no names
      expect(first('0 0 * * MON', spec), spec).toBe(
        spec === 'jenkins' ? undefined : '2026-01-05'
      );
    }
    expect(first('0 0 13 * 5', 'k8s')).toBe('2026-01-02');
    // Friday the 13th
    expect(first('0 0 13 * 5', 'jenkins')).toBe('2026-02-13');
    for (const [spec, prefix, suffix] of [
      ['quartz', '0 ', ''],
      ['aws', '', ' *'],
    ]) {
      const cron = (days: string) => `${prefix}0 0 ${days}${suffix}`;
      expect(first(cron('? * 1'), spec), spec).toBe('2026-01-04');
      expect(first(cron('? * 2'), spec), spec).toBe('2026-01-05');
      expect(first(cron('? * MON'), spec), spec).toBe('2026-01-05');
      expect(first(cron('13 * 5'), spec), spec).toBeUndefined();
    }
  });
});

describe('hash', () => {
  const digest = (text: string, algorithm: string, key?: string) =>
    encodeDigest(
      digestBytes(new TextEncoder().encode(text), {
        algorithm: algorithm as HashAlgorithm,
        key: key === undefined ? key : new TextEncoder().encode(key),
      }),
      'hex'
    );

  it('calculates the values of the examples', () => {
    const [text, algorithm, hash] = valuesOf('hash', 0);
    expect(digest(text, algorithm)).toBe(hash);
    // What "echo hello | sha256sum" prints
    expect(digest(`${text}\n`, algorithm)).toBe(
      '5891b5b522d5df086d0ff0b110fbd9d21bb4fc7163af34d08286a2e846f6be03'
    );
    const [message, key, hmacAlgorithm, mac] = valuesOf('hash', 1);
    expect(digest(message, hmacAlgorithm, key)).toBe(mac);
  });
});

describe('uuid', () => {
  it('creates the UUID of the example at that time', () => {
    const [uuid, time] = valuesOf('uuid');
    const bytes = uuid.replaceAll('-', '').match(/../g)!;
    vi.useFakeTimers({ toFake: ['Date'], now: Date.parse(time) });
    onTestFinished(() => void vi.useRealTimers());
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      // The tool has to replace the version, the variant and the time
      const random = [255, 255, 255, 255, 255, 255, 0xfc, 0xc3, 0xd8];
      bytes.slice(9).forEach((byte) => random.push(parseInt(byte, 16)));
      (array as Uint8Array).set(random);
      return array;
    });
    open(uuidTool, { type: 'uuid-v7', count: 1, format: 'lowercase' });
    expect(screen.getByText(uuid)).toBeTruthy();
  });
});

describe('password', () => {
  /** Bits and rating of passwords with these options */
  function strength(length: number, options: object) {
    // 0, 1, 2, ... so a long password has every character the tool uses
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      (array as Uint8Array).forEach((_, i, bytes) => (bytes[i] = i));
      return array;
    });
    const read = () => document.querySelector('li code')!.textContent!;
    open(passwordTool, { length: 128, ...options });
    const characters = new Set(read()).size;
    open(passwordTool, { length, ...options });
    expect(read()).toHaveLength(length);
    const rating = screen.getByText(/^(Weak|Medium|Strong|Very Strong)$/);
    return [length * Math.log2(characters), rating.textContent] as const;
  }

  it('rates passwords as the help says', () => {
    const noSymbols = { includeSymbols: false };
    const digits = {
      ...noSymbols,
      includeUppercase: false,
      includeLowercase: false,
    };
    const lowercase = { ...digits, includeLowercase: true, includeNumbers: false };
    const results = [
      strength(8, digits),
      strength(12, noSymbols),
      strength(16, {}),
    ];
    expect(results.map(([bits]) => `${Math.round(bits)} bits`)).toEqual(
      valuesOf('password')
    );
    expect(results.map(([, rating]) => rating)).toEqual([
      'Weak',
      'Very Strong',
      'Very Strong',
    ]);
    expect(strength(20, lowercase)[0]).toBeGreaterThan(strength(12, {})[0]);
  });
});

describe('regex', () => {
  const FLAGS = { g: false, i: false, m: false, s: false, u: false, y: false };
  const test = (pattern: string, flags: string, text: string, extra = {}) => {
    stubRegexWorker();
    return open(regexTool, {
      pattern,
      text,
      flags: {
        ...FLAGS,
        ...Object.fromEntries([...flags].map((flag) => [flag, true])),
      },
      ...extra,
    });
  };
  const matches = () =>
    screen
      .queryAllByText(/^Match #\d+ at index/)
      .map(({ nextElementSibling }) => nextElementSibling!.textContent)
      .join('\n');

  it('finds the dates of the example', async () => {
    const [pattern, flags, text, found] = valuesOf('regex', 0);
    test(pattern, flags, text);
    await waitFor(() => expect(matches()).toBe(found));
    expect(document.body.textContent).toMatch(/year.*2025.*month.*11/);
  });

  it('replaces the text of the example', async () => {
    const [pattern, text, replacement, result] = valuesOf('regex', 1);
    test(pattern, '', text, { replacementEnabled: true, replacement });
    await waitFor(() => expect(screen.getByDisplayValue(result)).toBeTruthy());
  });

  it.each([
    ['only the first without g', 'a', '', 'aa', 'a'],
    ['no é with \\w', '\\w+', 'g', 'caf\u00e9 \ud55c', 'caf'],
    ['all letters with \\p{L}', '\\p{L}+', 'gu', 'caf\u00e9 \ud55c', 'caf\u00e9\n\ud55c'],
    ['syllables with [가-힣]', '[가-힣]+', 'g', 'a한글b', '한글'],
    ['one start without m', '^.', 'g', 'a\nb', 'a'],
    ['every line with m', '^.', 'gm', 'a\nb', 'a\nb'],
    ['line breaks with s', 'a.b', 's', 'a\nb', 'a\nb'],
  ])('finds %s', async (_, pattern, flags, text, found) => {
    test(pattern, flags, text);
    await waitFor(() => expect(matches()).toBe(found));
  });

  it('names the time limit and an equal pattern without nesting', () => {
    for (const locale of LOCALES) {
      const { answer } = TOOL_HELP.regex![locale].questions.find(({ answer }) =>
        answer.includes('^(a+)+$')
      )!;
      expect(answer, locale).toMatch(
        new RegExp(`(^|\\D)${TIME_LIMIT_MS / 1000} ?(seconds|초|秒|segundos)`)
      );
      expect(answer, locale).toContain('^a+$');
    }
    for (const text of ['', 'a', 'aaa', 'aab', 'ba']) {
      expect(/^a+$/.exec(text)?.[0]).toBe(/^(a+)+$/.exec(text)?.[0]);
    }
  });

  it('reports the syntax of other languages', () => {
    for (const pattern of ['(?P<name>a)', 'a++', '(?>a)']) {
      expect(() => new RegExp(pattern), pattern).toThrow(SyntaxError);
    }
  });
});

describe('jwt-decoder', () => {
  it('decodes and verifies the example', async () => {
    const [token, header, payload, key] = valuesOf('jwtDecoder');
    const parts = token.split('.').map(base64UrlDecode);
    expect(parts.slice(0, 2)).toEqual([header, payload]);
    expect(await verifyJwtSignature(token, key, 'HS256')).toBe(true);
    // The key as Base64, as some services show it
    expect(await verifyJwtSignature(token, btoa(key), 'HS256')).toBe(false);

    open(jwtDecoderTool, { token, verifyKey: key });
    expect(await screen.findByText('Verified')).toBeTruthy();
    // Without exp and nbf there is no time to check
    expect(screen.getByText('Valid')).toBeTruthy();
  });
});

describe('curl', () => {
  const codes = (command: string) =>
    parseCurl(command).warnings.map(({ code }) => code);

  it('takes the command of the example apart', () => {
    const [command, method, params, headers] = valuesOf('curl');
    const { request, warnings } = parseCurl(command);
    const lines = (items: { key: string; value: string }[]) =>
      items.map(({ key, value }) => `${key}: ${value}`).join('\n');
    expect(request.method).toBe(method);
    expect(lines(request.query)).toBe(params);
    expect(lines(request.headers)).toBe(headers);
    expect(warnings).toEqual([]);
  });

  it('answers the questions as the tool behaves', () => {
    const url = 'https://example.com/';
    for (const option of ['-d a=1', "--json '{}'", '-F a=1']) {
      expect(parseCurl(`curl ${url} ${option}`).request.method).toBe('POST');
    }
    const { request } = parseCurl(`curl -G ${url} -d a=1`);
    expect([request.method, request.url]).toEqual(['GET', `${url}?a=1`]);

    for (const end of ['| jq .', `; curl ${url}b`]) {
      expect(parseCurl(`curl ${url}a ${end}`).request.url).toBe(`${url}a`);
    }
    expect(codes(`curl ${url} -d @data.json`)).toEqual([
      'UNSUPPORTED_DATA_FILE',
    ]);
    const token = `curl ${url} -H "Authorization: $TOKEN"`;
    expect(codes(token)).toEqual(['SHELL_EXPANSION']);
    expect(parseCurl(token).request.headers[0].value).toBe('$TOKEN');
    expect(codes(`curl --retry 3 ${url}`)).toEqual([]);
    // As copied for the Windows command prompt
    expect(
      parseCurl(`curl ^"${url}^" ^\n  -H ^"Accept: text/html^"`).request
    ).toMatchObject({ url, headers: [{ key: 'Accept', value: 'text/html' }] });
  });
});

describe('api-tester', () => {
  it('copies the request of the example as cURL', () => {
    const [method, url, text, command] = valuesOf('apiTester');
    const state = {
      method,
      url,
      queryParams: [createKeyValueItem('notify', 'true')],
      headers: [createKeyValueItem('Content-Type', 'application/json')],
      body: { kind: 'json', text },
    } as ApiTesterState;
    expect(toCurlCommand(state)).toBe(command);
    // The address field reads the same command
    expect(parseCurl(command).request).toMatchObject({
      method,
      url,
      body: { kind: 'json', text },
    });
  });
});

describe('api-diff', () => {
  const compare = (a: string, b: string) =>
    findDifferentFields(JSON.parse(a), JSON.parse(b));

  it('finds the differences of the example', () => {
    const [a, b, paths, valuesA, valuesB] = valuesOf('apiDiff');
    const fields = compare(a, b);
    const column = (texts: string[]) => texts.join('\n');
    expect(column(fields.map(({ path }) => path))).toBe(paths);
    expect(column(fields.map(({ valueA }) => formatDiffValue(valueA)))).toBe(
      valuesA
    );
    expect(column(fields.map(({ valueB }) => formatDiffValue(valueB)))).toBe(
      valuesB
    );
  });

  it('compares lists by position', () => {
    expect(compare('[1,2,3]', '[0,1,2,3]')).toHaveLength(4);
    expect(compare('[1,2,3]', '[1,2,3,4]')).toHaveLength(1);
  });
});

describe('api-burst-test', () => {
  it('calculates the values of the example', () => {
    const [times, ...results] = valuesOf('apiBurstTest');
    const { avg, p50, p95 } = calculateLatencyMetrics(
      times.replace(' ms', '').split(', ').map(Number)
    );
    expect([avg, p50, p95].map((value) => `${Math.round(value)} ms`)).toEqual(
      results
    );
  });

  it('has the limits that the help names', () => {
    expect(HARD_LIMITS).toMatchObject({
      MAX_CONCURRENCY_HTTP1: 6,
      MAX_CONCURRENCY_HTTP2: 50,
      MAX_TOTAL_REQUESTS: 10_000,
      MAX_DURATION_MS: 60_000,
      MAX_QPS: 1000,
      MAX_BODY_SIZE: 1_048_576,
    });
  });
});

describe('image-studio', () => {
  it('calculates the size and the file name of the example', () => {
    const [file, size, newSize, result] = valuesOf('imageStudio');
    const [width, height] = size.match(/\d+/g)!.map(Number);
    const onChange = vi.fn();
    renderApp(
      <ResizeSettings
        settings={IMAGE_STATE}
        onChange={onChange}
        source={{ width, height }}
        max={MAX_SIZE}
        presets={[]}
      />
    );
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Width (px)' }), {
      target: { value: '1200' },
    });
    const [{ resizeWidth, resizeHeight }] = onChange.mock.calls[0];
    expect(`${resizeWidth} × ${resizeHeight} px`).toBe(newSize);
    expect(buildOutputFileName(file, '', 'jpeg')).toBe(result);
  });

  it('has the limit and the quality that the help names', () => {
    expect(MAX_IMAGE_SIZE).toBe(50 * 1024 * 1024);
    expect(IMAGE_STATE.exportQuality).toBe(85);
  });
});

describe('video-studio', () => {
  it('shows the length of the example', () => {
    const [length, kept, removed, result] = valuesOf('videoStudio');
    const range = (text: string) => {
      const [start, end] = text.split(' – ').map(parseTime);
      return { start, end };
    };
    const { start, end } = range(kept);
    seed('video-studio', {
      trimEnabled: true,
      trimStart: start,
      trimEnd: end,
      cutEnabled: true,
      cutSegments: [{ id: '1', ...range(removed) }],
    });
    renderApp(<videoStudioTool.Component />);
    // Without a video, the tool assumes the length of the example
    const after = (name: string) =>
      screen.getByText(name).nextElementSibling!.textContent;
    expect(after('Original Duration')).toBe(length);
    expect(after('Output Duration')).toBe(result);
  });

  it('names the codecs of both formats', () => {
    renderApp(<videoStudioTool.Component />);
    expect(screen.getByText('MP4 (H.264)')).toBeTruthy();
    expect(screen.getByText('WebM (VP8)')).toBeTruthy();
  });

  it('has the limit that the help names', () => {
    expect(MAX_VIDEO_SIZE).toBe(500 * 1024 * 1024);
  });
});

describe('jwt-encoder', () => {
  const stored = () => {
    leavePage();
    return localStorage.getItem(buildToolStateKey('jwt-encoder'))!;
  };

  it.each([
    ['signed', 0],
    ['unsigned', 1],
  ])('creates the %s token of the examples', async (_, index) => {
    const values = new Map(english('jwtEncoder').examples[index].values);
    seed('jwt-encoder', {
      headerJson: values.get('Header (JSON)'),
      payloadJson: values.get('Payload (JSON)'),
      secretKey: values.get('Secret Key') ?? '',
    });
    renderApp(<jwtEncoderTool.Component />);
    const token = values.get('Encoded JWT Token')!;
    await waitFor(() => expect(screen.getByDisplayValue(token)).toBeTruthy());
    expect(token.endsWith('.')).toBe(index === 1);
  });

  it('offers the algorithms and keeps the key as the help says', () => {
    renderApp(<jwtEncoderTool.Component />);
    fireEvent.click(screen.getByRole('button', { name: /^Algorithm / }));
    const options = screen.getAllByRole('option');
    expect(options.map(({ textContent }) => textContent)).toEqual([
      'None (unsigned)',
      'HS256',
      'HS384',
      'HS512',
    ]);
    fireEvent.click(options[1]);
    fireEvent.change(
      screen.getByPlaceholderText('Enter secret key for signing'),
      { target: { value: 'my test key' } }
    );
    expect(stored()).not.toContain('my test key');
    fireEvent.click(
      screen.getByRole('switch', { name: 'Remember the key in this browser' })
    );
    expect(stored()).toContain('my test key');
    // exp and iat are not added
    expect(JSON.parse(JSON.parse(stored()).state.payloadJson)).toEqual({
      sub: '1234567890',
      name: 'John Doe',
    });
    fireEvent.click(screen.getByTitle('Reset Tool'));
    expect(stored()).not.toContain('my test key');
  });
});
