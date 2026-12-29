import { describe, expect, it } from 'vitest';
import { readValues, restoreStatements, toLiteral } from './restore';
import type { Dialect } from './tokenizer';

const restore = (text: string, dialect: Dialect = 'mysql', values = '') =>
  restoreStatements(text, values, dialect);

/** SQL of each statement, or the code of its error */
const results = (text: string, dialect: Dialect = 'mysql', values = '') =>
  restore(text, dialect, values).map(({ sql, error }) => sql ?? error?.code);

const warnings = (text: string, dialect: Dialect = 'mysql') =>
  restore(text, dialect).map((statement) =>
    statement.warnings.map(({ code }) => code)
  );

const log = (sql: string, parameters: string, prefix = '') =>
  `${prefix}==>  Preparing: ${sql}\n${prefix}==> Parameters: ${parameters}`;

describe('readValues', () => {
  it('reads values and null', () => {
    expect(readValues('1(Long), kim(String), null', 3)).toEqual({
      values: [
        { text: '1', type: 'Long' },
        { text: 'kim', type: 'String' },
        { text: 'null', type: null },
      ],
      isAmbiguous: false,
      found: 3,
    });
    expect(readValues(' ', 0).values).toEqual([]);
    expect(readValues('(String)', 1).values).toEqual([{ text: '', type: 'String' }]);
  });

  it('uses the number of parameters for values with a separator', () => {
    expect(readValues('a, b(String), 2(Integer)', 2)).toMatchObject({
      values: [{ text: 'a, b' }, { text: '2' }],
      isAmbiguous: false,
    });
    // The first two could be one value, but not a number
    expect(readValues('a(String), b(String), 2(Integer)', 2)).toMatchObject({
      values: [{ text: 'a(String), b' }, { text: '2' }],
      isAmbiguous: false,
    });
    expect(readValues('a(String), null', 1).values).toBeNull();
  });

  it('knows when there is more than one reading', () => {
    expect(
      readValues('a(String), b(String), c(String)', 2)
    ).toMatchObject({ isAmbiguous: true, found: 3 });
    expect(readValues('a(String), b(String), c(String)', 1)).toMatchObject({
      values: [{ text: 'a(String), b(String), c', type: 'String' }],
      isAmbiguous: false,
    });
  });

  it('has no reading for a wrong number or other text', () => {
    expect(readValues('1(Long)', 2)).toEqual({
      values: null,
      isAmbiguous: false,
      found: 1,
    });
    expect(readValues('1(Long), 2(Long)', 1).values).toBeNull();
    expect(readValues('abc', 1)).toMatchObject({ values: null, found: 0 });
    expect(readValues('1(Long), abc', 1).values).toBeNull();
    expect(readValues('', 1).values).toBeNull();
  });

  it('reads a long list fast', () => {
    const list = Array.from({ length: 5000 }, (_, i) => `v${i}, x(String)`);
    const { values, isAmbiguous } = readValues(list.join(', '), 5000);
    expect(values).toHaveLength(5000);
    expect(values?.[4999].text).toBe('v4999, x');
    expect(isAmbiguous).toBe(false);
  });
});

describe('toLiteral', () => {
  it.each([
    ['12', 'Long', '12'],
    ['-1.50', 'BigDecimal', '-1.50'],
    ['1.0E10', 'Double', '1.0E10'],
    ['NaN', 'Double', "'NaN'"],
    ['true', 'Boolean', 'TRUE'],
    ['2026-01-02 03:04:05.0', 'Timestamp', "'2026-01-02 03:04:05.0'"],
    ["it's", 'String', "'it''s'"],
    ['a\\b', 'String', "'a\\\\b'"],
    ['ACTIVE', 'Status', "'ACTIVE'"],
    ['12', 'String', "'12'"],
    ['null', 'String', "'null'"],
  ])('writes %s (%s) as %s', (text, type, expected) => {
    expect(toLiteral({ text, type }, 'mysql')).toBe(expected);
  });

  it('follows the dialect', () => {
    const slash = { text: 'a\\b', type: 'String' };
    expect(toLiteral(slash, 'mariadb')).toBe("'a\\\\b'");
    expect(toLiteral(slash, 'postgresql')).toBe("'a\\b'");
    const yes = { text: 'true', type: 'Boolean' };
    expect(toLiteral(yes, 'oracle')).toBe('1');
    expect(toLiteral({ ...yes, text: 'false' }, 'sqlserver')).toBe('0');
    expect(toLiteral({ text: '가', type: 'String' }, 'sqlserver')).toBe("N'가'");
    expect(toLiteral({ text: 'null', type: null }, 'sqlite')).toBe('NULL');
  });
});

describe('restoreStatements', () => {
  it('restores a statement with any prefix', () => {
    const expected = "select * from user where id = 1 and name = 'kim' and x = NULL";
    const sql = 'select * from user where id = ? and name = ? and x = ?';
    for (const prefix of [
      '',
      '2026-01-02 03:04:05.678 DEBUG 1 --- [nio-8080-exec-1] c.e.UserMapper.find : ',
      'DEBUG [main] - ',
      '03:04:05 [main] DEBUG com.example.UserMapper.find -- ',
    ]) {
      expect(results(log(sql, '1(Long), kim(String), null', prefix))).toEqual([
        expected,
      ]);
    }
  });

  it('fills only parameters, not strings, comments and names', () => {
    expect(
      results(log("select '?', `a?` /* ? */ from t where a = ?", '1(Integer)'))
    ).toEqual(["select '?', `a?` /* ? */ from t where a = 1"]);
    expect(
      results(log('select a ?? ? from t', 'x(String)'), 'postgresql')
    ).toEqual(["select a ? 'x' from t"]);
  });

  it('does not create a comment with a negative number', () => {
    expect(results(log('select 5-?', '-1(Integer)'))).toEqual(['select 5- -1']);
  });

  it('restores nested queries, other lines in between and no parameters', () => {
    const text = [
      '==>  Preparing: select * from a where id = ?',
      '==> Parameters: 1(Long)',
      '====>  Preparing: select * from b where a = ?',
      '====> Parameters: 2(Long)',
      '<====      Total: 1',
      '<==      Total: 1',
      'Something else',
      '==>  Preparing: select 1',
      '==> Parameters: ',
    ].join('\n');
    expect(results(text)).toEqual([
      'select * from a where id = 1',
      'select * from b where a = 2',
      'select 1',
    ]);
    expect(warnings(text)).toEqual([[], [], []]);
  });

  it('restores each part of a batch', () => {
    const text = `${log('insert into t values (?)', '1(Integer)')}\n==> Parameters: 2(Integer)`;
    expect(results(text)).toEqual([
      'insert into t values (1)',
      'insert into t values (2)',
    ]);
  });

  it('separates threads by the prefix', () => {
    const text = [
      '10:00:00 [exec-1] ==>  Preparing: select a from a where x = ?',
      '10:00:01 [exec-2] ==>  Preparing: select b from b where x = ?',
      '10:00:02 [exec-1] ==> Parameters: 1(Long)',
      '10:00:03 [exec-2] ==> Parameters: 2(Long)',
    ].join('\n');
    expect(results(text)).toEqual([
      'select a from a where x = 1',
      'select b from b where x = 2',
    ]);
    expect(warnings(text)).toEqual([[], []]);
  });

  it('warns if nothing tells the threads apart', () => {
    const text = [
      '==>  Preparing: select a from a where x = ?',
      '==>  Preparing: select b from b where x = ? and y = ?',
      '==> Parameters: 1(Long), 2(Long)',
      '==> Parameters: 3(Long)',
    ].join('\n');
    expect(results(text)).toEqual([
      'select a from a where x = 3',
      'select b from b where x = 1 and y = 2',
    ]);
    expect(warnings(text)).toEqual([['unclearPair'], ['unclearPair']]);
  });

  it('accepts a prefix that changes with every line', () => {
    const text =
      '#1 ==>  Preparing: select ?\n#2 ==> Parameters: 1(Long)';
    expect(results(text)).toEqual(['select 1']);
  });

  it('reads values with line breaks', () => {
    const text = `${log('insert into t values (?, ?)', 'a')}\nb(String), 2(Integer)\n<==    Updates: 1`;
    expect(results(text)).toEqual(["insert into t values ('a\nb', 2)"]);
    const next = `${log('select ?, ?', '1(Long)')}\n2026-01-02 10:00:00 INFO x(String)`;
    expect(results(next)).toEqual(['countMismatch']);
  });

  it('marks ambiguous values and objects that are not in the log', () => {
    const text = log('select ?, ?', 'a(String), b(String), c(String)');
    expect(warnings(text)).toEqual([['ambiguousValues']]);
    const [bytes] = restore(log('select ?', '[B@1a2b3c(byte[])'));
    expect(bytes.warnings).toEqual([{ code: 'notInLog', type: 'byte[]' }]);
    expect(warnings(log('select ?', 'a@b(String)'))).toEqual([[]]);
  });

  it('reports statements it cannot restore', () => {
    expect(restore(log('select ?, ?', '1(Long)'))).toEqual([
      {
        sql: null,
        line: 1,
        error: { code: 'countMismatch', expected: 2, found: 1 },
        warnings: [],
      },
    ]);
    expect(results(log('select ?', '1(Long), 2(Long)'))).toEqual(['countMismatch']);
    expect(results(log('select ?', 'abc'))).toEqual(['unreadableValues']);
    expect(results(log('select ? -- a from t where b = ?', '1(Long), 2(Long)'))).toEqual(
      ['commentHidesRest']
    );
    expect(results(log("select 'a", '1(Long)'))).toEqual(['unclosed']);
    expect(results('==>  Preparing: select ?')).toEqual(['missingParameters']);
    expect(results('==>  Preparing: select 1')).toEqual(['select 1']);
    expect(results('==> Parameters: 1(Long)')).toEqual(['missingStatement']);
    expect(results('Executing: truncate table t')).toEqual(['truncate table t']);
  });

  it('accepts a statement and its values without a log', () => {
    const sql = 'select a\nfrom t\nwhere id = ?';
    const expected = ['select a\nfrom t\nwhere id = 1'];
    expect(results(sql, 'mysql', '1(Long)')).toEqual(expected);
    expect(results(sql, 'mysql', '==> Parameters: 1(Long)')).toEqual(expected);
    expect(results(`${sql}\n==> Parameters: 1(Long)`)).toEqual(expected);
    expect(results('==>  Preparing: select ?', 'mysql', '1(Long)')).toEqual([
      'select 1',
    ]);
    expect(
      results(sql, 'mysql', 'Parameters: 1(Long)\nParameters: 2(Long)')
    ).toHaveLength(2);
    expect(results(sql)).toEqual(['missingParameters']);
    expect(results(' ')).toEqual([]);
  });
});
