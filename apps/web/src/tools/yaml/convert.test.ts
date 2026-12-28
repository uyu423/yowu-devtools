import { describe, expect, it } from 'vitest';
import { convert, describeError } from './convert';

const toJson = (source: string) => convert({ source, direction: 'yaml2json', indent: 2 });
const toYaml = (source: string) => convert({ source, direction: 'json2yaml', indent: 2 });

describe('integers in YAML', () => {
  it.each([
    ['9007199254740991', '9007199254740991'],
    ['9007199254740992', '9007199254740992'],
    ['9007199254740993', '9007199254740993'],
    ['-9007199254740993', '-9007199254740993'],
    ['0xFFFFFFFFFFFFFFFF', '18446744073709551615'],
    ['"9007199254740993"', '"9007199254740993"'],
    ['0', '0'],
    ['1.5', '1.5'],
    ['.nan', 'null'],
  ])('%s becomes %s', (yaml, json) => {
    expect(toJson(yaml)).toBe(json);
  });

  it('keeps large integers used as keys and behind aliases', () => {
    expect(JSON.parse(toJson('12345678901234567890: x'))).toEqual({ '12345678901234567890': 'x' });
    expect(toJson('- &id 9007199254740993\n- *id')).toBe(
      '[\n  9007199254740993,\n  9007199254740993\n]'
    );
  });
});

describe('integers in JSON', () => {
  it.each([
    ['9007199254740991', '9007199254740991\n'],
    ['9007199254740993', '9007199254740993\n'],
    ['-123456789012345678901234567890', '-123456789012345678901234567890\n'],
    ['"9007199254740993"', '"9007199254740993"\n'],
    ['1234567890123456.5', '1234567890123456.5\n'],
    ['{"9007199254740993":1}', '"9007199254740993": 1\n'],
  ])('%s becomes %j', (json, yaml) => {
    expect(toYaml(json)).toBe(yaml);
  });

  it('leaves digits inside strings alone, also next to escaped quotes', () => {
    const text = 'say "9007199254740993" \\ 9007199254740993';
    const yaml = toYaml(JSON.stringify({ text, end: '\\', id: 0 }).replace(':0', ':9007199254740993'));
    expect(yaml.endsWith('\nid: 9007199254740993\n')).toBe(true);
    expect(JSON.parse(toJson(yaml.replace(/id: .*/, 'id: 0')))).toEqual({ text, end: '\\', id: 0 });
  });

  it('handles long strings full of escapes', () => {
    const line = '\\n'.repeat(2_000_000);
    expect(toYaml(`[${'9'.repeat(20)}, "${line}"]`)).toMatch(/^- 99999999999999999999\n/);
  });
});

it('describes errors with and without a position', () => {
  const failure = (run: () => unknown) => {
    try {
      run();
    } catch (error) {
      return describeError(error);
    }
  };
  expect(failure(() => toJson('a: 1\nb: "open'))).toMatch(/\(line 2, col \d+\)$/);
  expect(failure(() => toYaml('{9007199254740993}'))).toMatch(/JSON/);
});
