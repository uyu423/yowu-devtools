// Hibernate and p6spy. The line formats and most values are from real logs of
// Hibernate 5.6, 6.6 and p6spy with the console pattern of Spring Boot, with
// shortened statements. Those logs have no show_sql, no batch and no
// "extracted value" of Hibernate 6: these lines are made up.
import { describe, expect, it } from 'vitest';
import { processSql } from './process';
import { isLog, restoreStatements } from './restore';
import type { Dialect } from './tokenizer';

const restore = (text: string, dialect: Dialect = 'mysql', values = '') =>
  restoreStatements(text, values, dialect);
const results = (text: string, dialect: Dialect = 'mysql', values = '') =>
  restore(text, dialect, values).map(({ sql, error }) => sql ?? error?.code);
const warnings = (text: string) =>
  restore(text).map((statement) => statement.warnings.map(({ code }) => code));

const AT = '2026-12-30T16:59:08.953+09:00';
const THREAD = '4711 --- [demo] [nio-8080-exec-1]';
const SQL = `${AT} DEBUG ${THREAD} org.hibernate.SQL                        : `;
const SHOW = `${AT} DEBUG ${THREAD} org.hibernate.SQL                        : `;
const BIND6 = `${AT} TRACE ${THREAD} org.hibernate.orm.jdbc.bind              : `;
const BIND5 = `${AT} TRACE ${THREAD} o.h.type.descriptor.sql.BasicBinder      : `;
const EXTRACT = `${AT} TRACE ${THREAD} o.h.type.descriptor.sql.BasicExtractor   : `;
const P6 = `${AT}  INFO ${THREAD} p6spy                                    : `;
const URL = 'url jdbc:p6spy:h2:mem:a;DB_CLOSE_DELAY=-1';

const bind6 = (...values: [string, string][]) =>
  values
    .map(([type, value], i) => `${BIND6}binding parameter (${i + 1}:${type}) <- [${value}]`)
    .join('\n');
const bind5 = (...values: [string, string][]) =>
  values
    .map(([type, value], i) => `${BIND5}binding parameter [${i + 1}] as [${type}] - [${value}]`)
    .join('\n');
const single = (prepared: string, filled: string, category = 'statement') =>
  `${P6}1798617557696|0|${category}|connection 1|${URL}|${prepared}|${filled}`;
const multi = (prepared: string, filled: string, category = 'statement') =>
  `${P6}#1798617559969 | took 0ms | ${category} | connection 1| ${URL}\n${prepared}\n${filled};`;

/** The value of one parameter in "select ?" */
const literal = (type: string, value: string, dialect: Dialect = 'mysql') =>
  results(`${SQL}select ?\n${bind6([type, value])}`, dialect)[0]?.slice(7);

describe('Hibernate', () => {
  it('restores Hibernate 6 and 5, and leaves out extracted values', () => {
    const sql = `${SQL}insert into item (id,name,active) values (?,?,?)`;
    const expected = ["insert into item (id,name,active) values (1,'O''Neil',FALSE)"];
    const values: [string, string][] = [
      ['BIGINT', '1'],
      ['VARCHAR', "O'Neil"],
      ['BOOLEAN', 'false'],
    ];
    expect(results(`${sql}\n${bind6(...values)}`)).toEqual(expected);
    const extracted = [
      `${EXTRACT}extracted value ([id1_0_] : [BIGINT]) - [27]`,
      `${BIND6.replace('bind  ', 'extract')}extracted value (1:BIGINT) -> [27]`,
    ].join('\n');
    const old = `${sql}\n${bind5(...values)}\n${extracted}`;
    expect(results(old)).toEqual(expected);
    expect(restore(old)[0].warnings).toEqual([]);
  });

  it('reads statements with several lines and of show_sql', () => {
    const formatted = `    insert \n    into\n        item\n        (id) \n    values\n        (?)`;
    const expected = `insert \n    into\n        item\n        (id) \n    values\n        (1)`;
    expect(results(`${SQL}\n${formatted}\n${bind6(['BIGINT', '1'])}`)).toEqual([expected]);
    expect(results(`Hibernate: \n${formatted}\n${bind6(['BIGINT', '1'])}`)).toEqual([expected]);
    const stdout = `Hibernate: select name from item where id=?\n${bind6(['BIGINT', '1'])}\nDone.`;
    expect(results(stdout)).toEqual(['select name from item where id=1']);
    expect(results('Hibernate: select 1\nDone.')).toEqual(['select 1']);
    // A text block of a native query keeps its lines
    expect(results(`${SQL}select *\nfrom item\n\nDone.`)).toEqual(['select *\nfrom item']);
  });

  it('writes a value by its JDBC type, not by its look', () => {
    expect(literal('VARCHAR', '1')).toBe("'1'");
    expect(literal('NUMERIC', '988.50')).toBe('988.50');
    expect(literal('INTEGER', '-441191359')).toBe('-441191359');
    expect(literal('DOUBLE', 'NaN')).toBe("'NaN'");
    expect(literal('VARCHAR', 'null')).toBe('NULL');
    expect(literal('BOOLEAN', 'true')).toBe('TRUE');
    expect(literal('BIT', 'false', 'sqlserver')).toBe('0');
    expect(literal('BIT', '1')).toBe('1');
    expect(literal('CHAR', "'")).toBe("''''");
    expect(literal('ENUM', 'BLUE')).toBe("'BLUE'");
    expect(literal('UUID', 'bdf81cb6-96c6-97fc-b258-30697914dd2e')).toBe(
      "'bdf81cb6-96c6-97fc-b258-30697914dd2e'"
    );
  });

  it('warns for an enum which is stored as a number', () => {
    const log = `${SQL}select ?, ?\n${bind6(['TINYINT', 'BLUE'], ['TINYINT', 'RED'])}`;
    expect(restore(log)[0]).toMatchObject({
      sql: "select 'BLUE', 'RED'",
      warnings: [{ code: 'enumName', type: 'TINYINT' }],
    });
    expect(restore(log)[0].warnings).toHaveLength(1);
  });

  it.each([
    ['mysql', "X'0102C8'"],
    ['mariadb', "X'0102C8'"],
    ['sqlite', "X'0102C8'"],
    ['postgresql', "'\\x0102C8'"],
    ['oracle', "HEXTORAW('0102C8')"],
    ['sqlserver', '0x0102C8'],
  ] as const)('writes bytes for %s', (dialect, expected) => {
    expect(literal('VARBINARY', '[1, 2, -56]', dialect)).toBe(expected);
  });

  it('marks a reference to a large object', () => {
    const log = `${SQL}select ?\n${bind6(['BLOB', 'org.example.Blob@1a2b'])}`;
    expect(restore(log)[0].warnings).toEqual([{ code: 'notInLog', type: 'BLOB' }]);
  });

  it('keeps the offset of a date-time and leaves out the zone name', () => {
    const zoned = '2026-12-29T22:00:30.123456+09:00[Asia/Seoul]';
    expect(literal('TIMESTAMP_WITH_TIMEZONE', zoned)).toBe(
      "'2026-12-29T22:00:30.123456+09:00'"
    );
    expect(literal('TIMESTAMP_WITH_TIMEZONE', zoned, 'oracle')).toBe(
      "'2026-12-29 22:00:30.123456+09:00'"
    );
    expect(literal('TIMESTAMP_UTC', '2026-12-29T12:59:03.924Z')).toBe(
      "'2026-12-29T12:59:03.924Z'"
    );
  });

  it('adds the seconds which java.time leaves out if they are 0', () => {
    expect(literal('TIMESTAMP', '2026-12-29T07:40', 'postgresql')).toBe(
      "'2026-12-29T07:40:00'"
    );
    expect(
      literal('TIMESTAMP_WITH_TIMEZONE', '2026-12-29T07:40+09:00[Asia/Seoul]')
    ).toBe("'2026-12-29T07:40:00+09:00'");
    expect(literal('TIMESTAMP_UTC', '2026-12-29T07:40Z', 'oracle')).toBe(
      "'2026-12-29 07:40:00Z'"
    );
    expect(literal('TIME', '15:22', 'oracle')).toBe("'15:22:00'");
    expect(literal('TIME_WITH_TIMEZONE', '03:46-05:30')).toBe(
      "'03:46:00-05:30'"
    );
    expect(literal('TIME', '15:22:05')).toBe("'15:22:05'");
    expect(literal('DATE', '2026-12-29')).toBe("'2026-12-29'");
    expect(literal('VARCHAR', '15:22')).toBe("'15:22'");
    expect(literal('CHAR', '2026-12-29T07:40')).toBe("'2026-12-29T07:40'");
  });

  it('writes the 16 bytes of a UUID with a binary type', () => {
    const uuid = 'bdf81cb6-96c6-97fc-b258-30697914dd2e';
    const log = `${SQL}select ?\n${bind5(['BINARY', uuid])}`;
    expect(restore(log)[0]).toMatchObject({
      sql: "select X'BDF81CB696C697FCB25830697914DD2E'",
      warnings: [],
    });
    expect(literal('VARBINARY', uuid, 'postgresql')).toBe(
      "'\\xBDF81CB696C697FCB25830697914DD2E'"
    );
  });

  it('warns for other text with a binary type', () => {
    const log = `${SQL}select ?\n${bind5(['VARBINARY', 'org.example.Id@1a2b'])}`;
    expect(restore(log)[0]).toMatchObject({
      sql: "select 'org.example.Id@1a2b'",
      warnings: [{ code: 'notInLog', type: 'VARBINARY' }],
    });
    const longer = 'bdf81cb6-96c6-97fc-b258-30697914dd2e0';
    expect(literal('BINARY', longer)).toBe(`'${longer}'`);
    expect(literal('BINARY', 'null')).toBe('NULL');
  });

  // Hibernate 5.6 logged no value for "limit ?"
  const paged = [
    `${SQL}select * from item where name like ? and qty>? order by id limit ?`,
    bind5(['VARCHAR', "%O'Neil%"], ['INTEGER', '-5']),
  ].join('\n');

  it('keeps "?" for a value which the log does not have', () => {
    expect(restore(paged)[0]).toMatchObject({
      sql: "select * from item where name like '%O''Neil%' and qty>-5 order by id limit ?",
      warnings: [{ code: 'unbound', expected: 1 }],
    });
    // "offset ?" as the first parameter: made up
    const later = `${SQL}select * from t offset ? rows fetch first ? rows only\n${BIND5}binding parameter [2] as [INTEGER] - [10]`;
    expect(restore(later)[0]).toMatchObject({
      sql: 'select * from t offset ? rows fetch first 10 rows only',
      warnings: [{ code: 'unbound', expected: 1 }],
    });
  });

  it.each(['mysql', 'postgresql', 'oracle', 'sqlserver'] as const)(
    'formats a statement with a remaining "?" for %s',
    (dialect) => {
      const { statements } = processSql({
        mode: 'restore',
        source: paged,
        parameters: '',
        dialect,
        isPretty: true,
        indent: '2',
        keywordCase: 'upper',
      });
      // "limit" is no keyword of SQL Server and keeps its case there
      expect(statements?.[0].sql).toMatch(/limit\s+\?$/i);
      expect(statements?.[0].warnings.map(({ code }) => code)).toEqual([
        'unbound',
      ]);
    }
  );

  it('reads java.util.Date of Hibernate 5 without fractions', () => {
    const log = `${SQL}select ?\n${bind5(['TIMESTAMP', 'Wed Dec 30 08:00:58 KST 2026'])}`;
    expect(restore(log)[0]).toMatchObject({
      sql: "select '2026-12-30 08:00:58'",
      warnings: [{ code: 'noFraction' }],
    });
  });

  it('reads values with line breaks, brackets and binding lines', () => {
    const log = [
      `${SQL}select ?, ?, ?`,
      bind6(
        ['VARCHAR', 'as [VARCHAR]1\n한글'],
        ['VARCHAR', '  \\\n] as []'],
        ['VARCHAR', '<null>binding parameter (1:VARCHAR) <- [x]']
      ),
      `${SQL}select ?`,
      bind6(['VARCHAR', 'binding parameter [1] as [VARCHAR] - [x]']),
    ].join('\n');
    expect(results(log, 'postgresql')).toEqual([
      "select 'as [VARCHAR]1\n한글', '  \\\n] as []', '<null>binding parameter (1:VARCHAR) <- [x]'",
      "select 'binding parameter [1] as [VARCHAR] - [x]'",
    ]);
    // Cut off at the end
    expect(literal('VARCHAR', 'a]\nb')).toBe("'a]\nb'");
    expect(results(`${SQL}select ?\n${BIND6}binding parameter (1:VARCHAR) <- [a]\nrest`)).toEqual([
      "select 'a'",
    ]);
  });

  it('restores each set of a batch', () => {
    const log = [
      `${SQL}insert into t values (?)`,
      bind6(['BIGINT', '1']),
      bind6(['BIGINT', '2']),
    ].join('\n');
    expect(results(log)).toEqual([
      'insert into t values (1)',
      'insert into t values (2)',
    ]);
  });

  it('gives values to the last statement of their thread', () => {
    const other = (line: string) => line.replace('exec-1', 'exec-2');
    const log = [
      `${SQL}select a from a where x=?`,
      other(`${SQL}select b from b where x=?`),
      bind6(['BIGINT', '1']),
      other(bind6(['BIGINT', '2'])),
    ].join('\n');
    expect(results(log)).toEqual([
      'select a from a where x=1',
      'select b from b where x=2',
    ]);
    expect(warnings(log)).toEqual([[], []]);
  });

  it('warns if nothing tells the threads apart', () => {
    const log = [
      'Hibernate: select a from a where x=?',
      'Hibernate: select b from b where x=? and y=?',
      'binding parameter (1:BIGINT) <- [1]',
      'binding parameter (2:BIGINT) <- [2]',
      'binding parameter (1:BIGINT) <- [3]',
    ].join('\n');
    expect(results(log)).toEqual([
      'select a from a where x=3',
      'select b from b where x=1 and y=2',
    ]);
    expect(warnings(log)).toEqual([['unclearPair'], ['unclearPair']]);
  });

  it('accepts a prefix that changes with every line', () => {
    const log = [
      '#1 org.hibernate.SQL - select ?',
      '#2 bind - binding parameter (1:BIGINT) <- [1]',
    ].join('\n');
    expect(results(log)).toEqual(['select 1']);
  });

  it('reports statements it cannot restore', () => {
    const more = bind6(['BIGINT', '1'], ['BIGINT', '2']);
    expect(restore(`${SQL}select ?\n${more}`)[0].error).toEqual({
      code: 'countMismatch',
      expected: 1,
      found: 2,
    });
    // A position without a parameter
    const gap = `${SQL}select ?, ?\n${BIND5}binding parameter [2] as [BIGINT] - [1]\n${BIND5}binding parameter [3] as [BIGINT] - [1]`;
    expect(results(gap)).toEqual(['countMismatch']);
    expect(restore(`${SQL}select ?, ?`)[0].error).toEqual({
      code: 'missingBindings',
      expected: 2,
    });
    expect(results(bind6(['BIGINT', '1']))).toEqual(['missingStatement']);
    expect(results(`${SQL}select 'a\n${bind6(['BIGINT', '1'])}`)).toEqual(['unclosed']);
    expect(results(`${SQL}select 1\n${bind6(['BIGINT', '1'])}`)).toEqual([
      'select 1',
      'countMismatch',
    ]);
  });

  it('takes a copied statement or values from the second field', () => {
    const value = bind6(['BIGINT', '1']);
    expect(results(`select *\nfrom t where id=?\n${value}`)).toEqual([
      'select *\nfrom t where id=1',
    ]);
    expect(results('select ?', 'mysql', value)).toEqual(['select 1']);
    expect(results(`${SHOW}select ?`, 'mysql', value)).toEqual(['select 1']);
  });

  it('works together with MyBatis', () => {
    const log = [
      'DEBUG [exec-2] ==>  Preparing: select ?',
      `${SQL}select ?`,
      bind6(['VARCHAR', '==> Parameters: 9(Long)']),
      'DEBUG [exec-2] ==> Parameters: 2(Long)',
    ].join('\n');
    expect(results(log)).toEqual(['select 2', "select '==> Parameters: 9(Long)'"]);
  });
});

describe('p6spy', () => {
  const prepared = 'select * from item where name like ? and qty>?';
  const filled = "select * from item where name like '%O''Neil%' and qty>-5";

  it('takes the statement with values of both formats', () => {
    expect(results(single(prepared, filled))).toEqual([filled]);
    expect(results(multi(prepared, filled))).toEqual([filled]);
    expect(results(multi(prepared, filled, 'batch'))).toEqual([filled]);
    expect(results(single('delete from item', 'delete from item'))).toEqual([
      'delete from item',
    ]);
    // Without the url, and a Statement without prepared text
    expect(results('1798617557696|0|statement|connection 1||select 1')).toEqual([
      'select 1',
    ]);
  });

  it('leaves out other categories', () => {
    const log = [
      `${P6}1798617556972|0|rollback|connection 0|${URL}||`,
      `${P6}1798617557612|0|commit|connection 1|${URL}||`,
      multi('', '', 'commit'),
      single('select ?', 'select 1', 'result'),
      single('', ''),
    ].join('\n');
    expect(results(log)).toEqual([]);
    expect(isLog(log)).toBe(true);
  });

  it('splits although the statement contains "|"', () => {
    const sql = "select a || '|' from t where b=? and c=?";
    const values = "select a || '|' from t where b='x|select a || ' and c='|'";
    expect(results(single(sql, values))).toEqual([values]);
    expect(results(single("select '|'", "select '|'"))).toEqual(["select '|'"]);
    expect(results(multi('select ?,\n?', "select 'a\nb',\n2"))).toEqual([
      "select 'a\nb',\n2",
    ]);
  });

  it('puts values back that p6spy wrote into a string and a comment', () => {
    const sql = "select count(*) from item where name = '?' /* why? */ and id = ?";
    const values = "select count(*) from item where name = '3' /* whyNULL */ and id = ?";
    expect(results(single(sql, values))).toEqual([
      "select count(*) from item where name = '?' /* why? */ and id = 3",
    ]);
    // The value in the string is a text itself
    expect(results(single("select '?', ?", "select ''a'', ?"))).toEqual([
      "select '?', 'a'",
    ]);
  });

  it('writes values for the database', () => {
    const log = single('select ?, ?, ?, ?', "select '\\', true, NULL, NaN");
    expect(results(log)).toEqual(["select '\\\\', TRUE, NULL, 'NaN'"]);
    expect(results(log, 'oracle')).toEqual(["select '\\', 1, NULL, 'NaN'"]);
  });

  it('shows the filled text as it is if it does not fit', () => {
    expect(results(single('select ?', 'select my_value(1)'))).toEqual([
      'unreadableValues',
    ]);
    expect(results(single("select 'a, ?", "select 'a, 1"))).toEqual([
      "select 'a, 1",
    ]);
  });

  it('shows a statement once if Hibernate or MyBatis logged it too', () => {
    const formatted = '    select\n        ?';
    const log = [
      `${SQL}\n${formatted}`,
      bind6(['VARCHAR', 'a']),
      multi(formatted, "    select\n        'a'"),
      `${SQL}select ?`,
      single('select ?', "select 'b'"),
      'DEBUG [nio-8080-exec-1] ==>  Preparing: select ? from m',
      'DEBUG [nio-8080-exec-1] ==> Parameters: c(String)',
      single('select ? from m', "select 'c' from m"),
    ].join('\n');
    expect(results(log)).toEqual([
      "select\n        'a'",
      "select 'b'",
      "select 'c' from m",
    ]);
  });

  it('shows statements of another thread, and each repetition', () => {
    const log = [
      `${SQL.replace('exec-1', 'exec-2')}select 1`,
      `${SQL}select 1`,
      `${SQL}select 1`,
      single('select 1', 'select 1'),
    ].join('\n');
    expect(results(log)).toHaveLength(3);
  });

  it('does not report values whose statement only p6spy has', () => {
    const log = `${bind6(['BIGINT', '1'])}\n${single('select ?', 'select 1')}`;
    expect(results(log)).toEqual(['select 1']);
  });

  it('does not read CustomLineFormat', () => {
    const custom = `${P6}0ms | statement | insert into t values ('binding parameter [1] as [VARCHAR] - [x]')`;
    expect(restore(`${SQL}select ?\n${bind6(['BIGINT', '1'])}\n${custom}`)).toHaveLength(1);
    expect(isLog(custom)).toBe(false);
  });
});

describe('isLog', () => {
  it('knows the lines of the logs', () => {
    for (const text of [
      `${SQL}select 1`,
      'DEBUG o.h.SQL - select 1',
      'Hibernate: select 1',
      'Hibernate: ',
      bind5(['BIGINT', '1']),
      bind6(['BIGINT', '1']),
      single('select 1', 'select 1'),
      multi('select 1', 'select 1'),
    ]) {
      expect(isLog(text), text).toBe(true);
    }
  });

  it('has no false alarm for SQL', () => {
    for (const sql of [
      "select a || '|' || b from t",
      'select * from hibernate_sequence',
      'select * from org.hibernate.SQL',
      "insert into log values ('binding parameter [1] as [VARCHAR] - [x]')",
      'select 1 -- Hibernate: no',
      'select * from p6spy where category = statement',
    ]) {
      expect(isLog(sql), sql).toBe(false);
    }
  });
});

describe('processSql', () => {
  const request = {
    parameters: '',
    dialect: 'mysql',
    isPretty: true,
    indent: '2',
    keywordCase: 'upper',
  } as const;

  it('formats restored binary values and points other modes to restore', () => {
    const source = `${SQL}select ?\n${bind6(['VARBINARY', '[1]'])}`;
    expect(processSql({ ...request, mode: 'restore', source }).statements).toEqual([
      { sql: "SELECT\n  X'01'", line: 1, warnings: [] },
    ]);
    expect(processSql({ ...request, mode: 'format', source }).problem).toEqual({
      code: 'isLog',
    });
  });

  it('restores a log of 1 MB in a few seconds', () => {
    const one = [
      `${SQL}insert into t values (?,?)`,
      bind6(['BIGINT', '1'], ['VARCHAR', 'a|b']),
      single('insert into t values (?,?)', "insert into t values (1,'a|b')"),
      `${SQL}select ?`,
    ].join('\n');
    const source = Array(Math.ceil(1_048_576 / one.length)).fill(one).join('\n');
    const started = performance.now();
    const statements = restore(source);
    expect(performance.now() - started).toBeLessThan(5000);
    expect(statements).toHaveLength(2 * source.split('|statement|').length - 2);
  });
});
