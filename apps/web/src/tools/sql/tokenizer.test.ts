import { describe, expect, it } from 'vitest';
import {
  DIALECTS,
  hasMapperTags,
  SqlError,
  tokenize,
  type Dialect,
} from './tokenizer';

const read = (sql: string, dialect: Dialect) =>
  tokenize(sql, dialect)
    .filter(({ type }) => type !== 'space')
    .map(({ type, text }) => `${type} ${text}`);

const errorOf = (sql: string, dialect: Dialect) => {
  try {
    tokenize(sql, dialect);
  } catch (error) {
    if (error instanceof SqlError) return [error.code, error.line];
    throw error;
  }
  return null;
};

describe('tokenize', () => {
  it.each(DIALECTS)('keeps every character in %s', (dialect) => {
    const sql =
      "SELECT a.\"b\", 'it''s', 1.5e-3 -- end\r\n FROM 표_1 /* x */ WHERE c<=#{id} AND ${x}😀";
    expect(
      tokenize(sql, dialect)
        .map(({ text }) => text)
        .join('')
    ).toBe(sql);
  });

  it.each([
    ['mysql', String.raw`'a\'b' x`, String.raw`'a\'b'`],
    ['postgresql', String.raw`'a\' x`, String.raw`'a\'`],
    ['postgresql', String.raw`E'a\'b' x`, String.raw`E'a\'b'`],
    ['postgresql', '$$it?$$ x', '$$it?$$'],
    ['postgresql', '$f$ $$ ? $f$ x', '$f$ $$ ? $f$'],
    ['oracle', "q'[it's]' x", "q'[it's]'"],
    ['oracle', "nq'!it's!' x", "nq'!it's!'"],
    ['sqlite', "'a''b' x", "'a''b'"],
  ] as [Dialect, string, string][])(
    'reads a string of %s: %s',
    (dialect, sql, text) => {
      expect(read(sql, dialect)).toEqual([`string ${text}`, 'word x']);
    }
  );

  it.each([
    ['mysql', '`a``?`'],
    ['sqlite', '`a?`'],
    ['sqlite', '[a?]'],
    ['sqlserver', '[a]]?]'],
    ['oracle', '"a?"'],
  ] as [Dialect, string][])('reads a quoted name of %s: %s', (dialect, sql) => {
    expect(read(sql, dialect)).toEqual([`name ${sql}`]);
  });

  it('reads # by dialect', () => {
    expect(read('1 # ?\n2', 'mysql')).toEqual(['word 1', 'comment # ?', 'word 2']);
    expect(read('#tmp a#b', 'sqlserver')).toEqual(['word #tmp', 'word a#b']);
    expect(read('a # b', 'postgresql')).toEqual(['word a', 'symbol #', 'word b']);
  });

  it('reads -- in MySQL as a comment only before a space', () => {
    expect(read('5--1', 'mysql')).toEqual([
      'word 5',
      'symbol -',
      'symbol -',
      'word 1',
    ]);
    expect(read('5--1', 'oracle')).toEqual(['word 5', 'comment --1']);
    expect(read('5-- 1', 'mysql')).toEqual(['word 5', 'comment -- 1']);
  });

  it('reads placeholders of MyBatis, also inside of names', () => {
    for (const dialect of DIALECTS) {
      expect(read('log_${month} #{id,jdbcType=BIGINT}a', dialect)).toEqual([
        'word log_',
        'placeholder ${month}',
        'placeholder #{id,jdbcType=BIGINT}',
        'word a',
      ]);
    }
    expect(read('v$session', 'oracle')).toEqual(['word v$session']);
  });

  it('reads comments in comments where the database does', () => {
    const sql = '/* a /* b */ c */';
    expect(read(sql, 'postgresql')).toEqual([`comment ${sql}`]);
    expect(read(sql, 'mysql')[0]).toBe('comment /* a /* b */');
  });

  it('names the line of a quote or comment without an end', () => {
    expect(errorOf("select 1,\n 'abc", 'mysql')).toEqual(['unclosed', 2]);
    expect(errorOf('select\n\n/* abc', 'oracle')).toEqual(['unclosed', 3]);
    expect(errorOf('/* /* */', 'postgresql')).toEqual(['unclosed', 1]);
    expect(errorOf('select `a', 'sqlite')).toEqual(['unclosed', 1]);
    expect(errorOf("select 'a'", 'mysql')).toBeNull();
  });
});

describe('hasMapperTags', () => {
  it.each([
    '<if test="id != null">and id = #{id}</if>',
    'where id in <foreach collection="ids" item="id">',
    '<include refid="columns"/>',
    'a <![CDATA[ < ]]> b',
    'a &lt; b',
  ])('finds %s', (sql) => {
    expect(hasMapperTags(sql)).toBe(true);
  });

  it.each([
    'a < b and c > d',
    "a = '<if test=\"x\">'",
    'if a <b and c> d',
    'a <> b',
  ])('accepts %s', (sql) => {
    expect(hasMapperTags(sql)).toBe(false);
  });
});
