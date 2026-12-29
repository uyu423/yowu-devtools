import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { I18N } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import { buildToolStateKey } from '@/lib/storageKeys';
import type { ToolHelp } from '@/lib/toolInfo';
import { renderApp } from '@/test/renderApp';
import { jsonTool } from '@/tools/json';
import { jwtEncoderTool } from '@/tools/jwt-encoder';
import { timeTool } from '@/tools/time';
import { TOOL_HELP } from '.';

vi.mock('@uiw/react-codemirror', () => ({
  default: (props: { value: string; onChange: (value: string) => void }) => (
    <textarea
      value={props.value}
      onChange={(event) => props.onChange(event.target.value)}
    />
  ),
}));

type HelpKey = 'json' | 'jwtEncoder' | 'time';
const KEYS = Object.keys(TOOL_HELP) as HelpKey[];
const LOCALES = Object.keys(I18N) as LocaleCode[];
const english = (key: HelpKey) => TOOL_HELP[key]!['en-US'];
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
    expect(questions.length).toBeLessThanOrEqual(5);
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
      const { common, tool } = I18N[locale];
      const shown = [...Object.values(common), ...Object.values(tool[key])];
      const help = TOOL_HELP[key]![locale];
      const quoted = textsOf(help).flatMap((text) =>
        [...text.matchAll(quotes[locale])].map(([, name]) => name)
      );
      expect(quoted.length).toBeGreaterThan(3);
      // The second JSON example compares two texts and has its own labels
      const labels = help.examples
        .slice(0, key === 'json' ? 1 : 2)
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

describe('json', () => {
  /** Text shown for the input, or null if it is not valid */
  function format(input: string, viewMode: 'pretty' | 'minified', extra = {}) {
    cleanup();
    seed('json', { input, viewMode, ...extra });
    renderApp(<jsonTool.Component />);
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
      ['[9007199254740993]', '[9007199254740992]'],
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

describe('jwt-encoder', () => {
  const stored = () => localStorage.getItem(buildToolStateKey('jwt-encoder'))!;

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
    const select = screen.getByRole<HTMLSelectElement>('combobox');
    expect([...select.options].map(({ value }) => value)).toEqual([
      'none',
      'HS256',
      'HS384',
      'HS512',
    ]);
    fireEvent.change(select, { target: { value: 'HS256' } });
    fireEvent.change(
      screen.getByPlaceholderText('Enter secret key for signing'),
      { target: { value: 'my test key' } }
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
