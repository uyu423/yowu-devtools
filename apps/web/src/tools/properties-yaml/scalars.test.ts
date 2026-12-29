import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  isDate,
  isPlain,
  quote,
  readYaml11,
  readYaml12,
  toJavaDouble,
} from './scalars';

describe('toJavaDouble', () => {
  it.each([
    [1, '1.0'],
    [1.5, '1.5'],
    [-0, '-0.0'],
    [0, '0.0'],
    [100, '100.0'],
    [1234567.89, '1234567.89'],
    [9999999, '9999999.0'],
    [1e7, '1.0E7'],
    [12345678.9, '1.23456789E7'],
    [0.001, '0.001'],
    [0.00025, '2.5E-4'],
    [0.05, '0.05'],
    [-1e21, '-1.0E21'],
    [Infinity, 'Infinity'],
    [NaN, 'NaN'],
  ])('writes %d as %s', (value, text) => {
    expect(toJavaDouble(value)).toBe(text);
  });
});

describe('values without quotes', () => {
  it.each([
    // text, YAML 1.1, YAML 1.2
    ['yes', 'boolean true', 'string yes'],
    ['Off', 'boolean false', 'string Off'],
    ['TRUE', 'boolean true', 'boolean true'],
    ['false', 'boolean false', 'boolean false'],
    ['0123', 'integer 83', 'integer 123'],
    ['089', 'string 089', 'integer 89'],
    ['0o17', 'string 0o17', 'integer 15'],
    ['0x1F', 'integer 31', 'integer 31'],
    ['-0x1F', 'integer -31', 'string -0x1F'],
    ['0b101', 'integer 5', 'string 0b101'],
    ['1_000', 'integer 1000', 'string 1_000'],
    ['+5', 'integer 5', 'integer 5'],
    ['-12', 'integer -12', 'integer -12'],
    ['12:30:45', 'integer 45045', 'string 12:30:45'],
    ['1:30.5', 'float 90.5', 'string 1:30.5'],
    ['99999999999999999999', 'integer 99999999999999999999', 'integer 99999999999999999999'],
    ['1e3', 'float 1000.0', 'float 1000.0'],
    ['1.50', 'float 1.5', 'float 1.5'],
    ['-1_0.5', 'float -10.5', 'string -1_0.5'],
    ['.5', 'float 0.5', 'float 0.5'],
    ['-.5', 'float -0.5', 'float -0.5'],
    ['+.5', 'float 0.5', 'float 0.5'],
    ['-.5e3', 'float -500.0', 'float -500.0'],
    ['-._5', 'string -._5', 'string -._5'],
    ['.inf', 'float Infinity', 'float Infinity'],
    ['-.Inf', 'float -Infinity', 'float -Infinity'],
    ['.nan', 'float NaN', 'float NaN'],
    ['-.nan', 'string -.nan', 'string -.nan'],
    ['~', 'null ', 'null '],
    ['', 'null ', 'null '],
    ['<<', 'merge <<', 'string <<'],
    ['y', 'string y', 'string y'],
    ['1.2.3', 'string 1.2.3', 'string 1.2.3'],
    ['192.168.0.1', 'string 192.168.0.1', 'string 192.168.0.1'],
  ])('reads %s', (text, yaml11, yaml12) => {
    const show = ({ type, text }: { type: string; text: string }) =>
      `${type} ${text}`;
    expect(show(readYaml11(text))).toBe(yaml11);
    expect(show(readYaml12(text))).toBe(yaml12);
  });

  it('knows dates', () => {
    for (const text of ['2026-01-02', '2026-1-2 03:04:05', '2026-01-02T03:04:05.6Z', '2026-01-02 03:04:05 +09:00']) {
      expect(isDate(text), text).toBe(true);
    }
    expect(isDate('2026-1-2')).toBe(false);
    expect(isDate('2026-01')).toBe(false);
  });
});

describe('isPlain', () => {
  it.each([
    'localhost', '8080', '-5', 'true', '1.5', '/a/b', 'jdbc:mysql://h:3306/db?a=b&c=d',
    '${PORT:8080}', '127.0.0.1:8080', '1.2.3', 'a#b', 'com.example.A', '10s', '한글 값', '*.txt'.slice(1), 'a, b',
  ])('needs no quotes for %s', (text) => {
    expect(isPlain(text)).toBe(true);
  });

  it.each([
    '', ' a', 'a ', '0123', '1_000', 'yes', 'no', 'on', 'off', 'True', 'y', 'N', '1e3',
    '12:30:45', '2026-01-02', 'null', '~', '# a', 'a #b', 'a: b', 'a:', '1.10', '+5', '1.0E3',
    '*a', '&a', '!a', '{a}', '[a]', '@a', '`a`', '%a', '|', '>', '- a', '-', '---', '? a',
    '"a"', "'a'", 'a\nb', 'a\tb', '\u0085', 'a\u2028', '=', '<<', '...', '.', '._1', '-.5', '+.5', '.5', '0_', '0x_', '-.', '0:1', ',a', '\ud800',
  ])('needs quotes for %j', (text) => {
    expect(isPlain(text)).toBe(false);
    expect(parse(quote(text), { version: '1.1' })).toBe(text);
    expect(parse(quote(text), { version: '1.2' })).toBe(text);
  });

  it('needs quotes for keys that are not text', () => {
    expect(isPlain('1', true)).toBe(false);
    expect(isPlain('true', true)).toBe(false);
    expect(isPlain('a-b', true)).toBe(true);
  });
});
