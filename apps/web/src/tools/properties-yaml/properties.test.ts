import { describe, expect, it } from 'vitest';
import { parseProperties, writeProperties } from './properties';
import { ConvertError } from './types';

const pairs = (source: string) =>
  parseProperties(source).documents.map(({ entries }) =>
    entries.map(({ key, value }) => [key, value])
  );
const codes = (source: string) =>
  parseProperties(source).warnings.map(({ code, line }) => [code, line]);
const write = (key: string, value: string, asciiOnly = false) =>
  writeProperties(
    [{ entries: [{ key, value, line: 1, comments: [] }], footer: [] }],
    asciiOnly
  ).output;

describe('parseProperties', () => {
  // The examples in the documentation of java.util.Properties.load
  it.each([
    ['Truth = Beauty', 'Truth', 'Beauty'],
    ['       Truth:Beauty', 'Truth', 'Beauty'],
    ['Truth                    :Beauty', 'Truth', 'Beauty'],
    [
      'fruits                           apple, banana, pear, \\\n                                  cantaloupe, watermelon, \\\n                                  kiwi, mango',
      'fruits',
      'apple, banana, pear, cantaloupe, watermelon, kiwi, mango',
    ],
    ['cheeses', 'cheeses', ''],
    ['\\:\\=', ':=', ''],
    ['a==b', 'a', '=b'],
    ['a = b  ', 'a', 'b  '],
    ['a\\ b\\tc=d\\ne', 'a b\tc', 'd\ne'],
    ['a=\\u0041\\uD55C\\z\\\\', 'a', 'A한z\\'],
    ['a=b\\\\\\\n c', 'a', 'b\\c'],
    ['a=b\\\n# no comment', 'a', 'b# no comment'],
    ['a=b\\', 'a', 'b'],
    ['a=b\\\n\n', 'a', 'b'],
    ['\\\n a=b', 'a', 'b'],
    ['\ufeffa=b', 'a', 'b'],
    ['a\f\t=\f b', 'a', 'b'],
  ])('reads %j', (source, key, value) => {
    expect(pairs(source)).toEqual([[[key, value]]]);
  });

  it('reads all line breaks and skips blank lines', () => {
    expect(pairs('a=1\r\n  \r\nb=2\rc=3\n\\\n\n')).toEqual([
      [['a', '1'], ['b', '2'], ['c', '3']],
    ]);
  });

  it('names the line of a wrong \\u', () => {
    for (const source of ['a=1\nb=\\u12', 'a=1\n\\uxyzw=1']) {
      expect(() => pairs(source)).toThrow(
        expect.objectContaining({ code: 'badUnicode', line: 2 })
      );
    }
    expect(() => pairs('a=\\u')).toThrow(ConvertError);
  });

  it('uses the last of equal keys', () => {
    expect(pairs('a=1\nb=2\na=3')).toEqual([[['b', '2'], ['a', '3']]]);
    expect(codes('a=1\nb=2\na=3')).toEqual([['repeatedName', 3]]);
  });

  it('attaches comments to the next property', () => {
    const { documents } = parseProperties(
      '# one\n  ! two \\u00e9 \\u0041\n\na=1\nb=2\n#end\n'
    );
    expect(documents[0].entries.map(({ comments }) => comments)).toEqual([
      [' one', ' two é \\u0041'],
      [],
    ]);
    expect(documents[0].footer).toEqual(['end']);
  });

  it('separates documents', () => {
    expect(pairs('a=1\n#---\na=2\n!---  \nb=3')).toEqual([
      [['a', '1']],
      [['a', '2']],
      [['b', '3']],
    ]);
    expect(pairs('a=1\n#--\nb=2\n #---\nc=3\n#----\nd=4')).toHaveLength(1);
    expect(pairs('#---\na=1\n#---\n')).toEqual([[['a', '1']]]);
  });

  it('warns if a separator has no effect next to a comment', () => {
    const source = 'a=1\n# x\n#---\nb=2';
    expect(pairs(source)).toHaveLength(1);
    expect(codes(source)).toEqual([['separatorIgnored', 3]]);
    expect(codes('a=1\n#---\n#x\nb=2')).toEqual([['separatorIgnored', 2]]);
    expect(pairs('a=1\n! x\n#---\nb=2')).toHaveLength(2);
  });
});

describe('writeProperties', () => {
  it.each([
    ['a', '1', 'a=1'],
    ['a b=c:d', '=:#! x', 'a\\ b\\=c\\:d==:#! x'],
    ['#a', ' a ', '\\#a=\\ a\\u0020'],
    ['a', ' ', 'a=\\u0020'],
    ['a\\b', 'c\\ \n\t\r\f', 'a\\\\b=c\\\\ \\n\\t\\r\\f'],
    ['a', '\0\u0085\u2028\ud800', 'a=\\u0000\\u0085\\u2028\\uD800'],
    ['키', '값😀', '키=값😀'],
  ])('writes %j and %j', (key, value, line) => {
    expect(write(key, value)).toBe(`${line}\n`);
    expect(pairs(line)).toEqual([[[key, value]]]);
  });

  it('writes only ASCII on request', () => {
    expect(write('é', '한😀', true)).toBe('\\u00E9=\\uD55C\\uD83D\\uDE00\n');
  });

  it('keeps comments from hiding a separator', () => {
    const entry = (key: string, comments: string[] = []) => ({
      key,
      value: '1',
      line: 1,
      comments,
    });
    const { output, warnings } = writeProperties(
      [
        { entries: [entry('a', [' é'])], footer: ['end'] },
        { entries: [], footer: ['---'] },
        { entries: [entry('b', [' b'])], footer: [] },
        { entries: [entry('c', [' c']), entry('d')], footer: ['last'] },
      ],
      true
    );
    expect(output.split('\n')).toEqual([
      // Readable, because no program reads it
      '# é', 'a=1', '!end', '! ---',
      '#---', 'b=1', '! b',
      '#---', 'c=1', '# c', 'd=1', '#last', '',
    ]);
    expect(warnings.map(({ code, key }) => [code, key])).toEqual([
      ['commentMoved', 'b'],
      ['commentMoved', 'c'],
    ]);
    expect(pairs(output)).toHaveLength(3);
  });

  it('writes only comments, or nothing', () => {
    expect(writeProperties([{ entries: [], footer: [' a'] }], false).output).toBe(
      '# a\n'
    );
    expect(writeProperties([], false).output).toBe('');
  });
});
