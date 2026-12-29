import { describe, expect, it } from 'vitest';
import {
  findDamage,
  formatSql,
  minifySql,
  type FormatOptions,
} from './format';
import { DIALECTS, SqlError, type Dialect } from './tokenizer';

const OPTIONS: FormatOptions = {
  dialect: 'mysql',
  indent: '2',
  keywordCase: 'preserve',
};

const errorOf = (action: () => unknown) => {
  try {
    action();
  } catch (error) {
    if (error instanceof SqlError) return [error.code, error.line];
    throw error;
  }
  return null;
};

describe('formatSql', () => {
  it.each(DIALECTS)('keeps the placeholders of MyBatis in %s', (dialect) => {
    const sql =
      'select * from log_${month} where id=#{id} and n=#{ n , jdbcType=BIGINT } order by ${sort}';
    expect(formatSql(sql, { ...OPTIONS, dialect })).toBe(
      [
        'select',
        '  *',
        'from',
        '  log_${month}',
        'where',
        '  id = #{id}',
        '  and n = #{ n , jdbcType=BIGINT }',
        'order by',
        '  ${sort}',
      ].join('\n')
    );
  });

  it.each(DIALECTS)('formats ? and :name in %s', (dialect) => {
    expect(
      formatSql('select a from t where b=? and c=:c', { ...OPTIONS, dialect })
    ).toBe('select\n  a\nfrom\n  t\nwhere\n  b = ?\n  and c = :c');
  });

  it('applies the indent and the case of keywords', () => {
    const format = (options: Partial<FormatOptions>) =>
      formatSql('Select a From t', { ...OPTIONS, ...options });
    expect(format({ indent: '4', keywordCase: 'upper' })).toBe(
      'SELECT\n    a\nFROM\n    t'
    );
    expect(format({ indent: 'tab', keywordCase: 'lower' })).toBe(
      'select\n\ta\nfrom\n\tt'
    );
  });

  it('does not take text that looks like a marker for a parameter', () => {
    const sql = 'select bind_0_, #{a} from t';
    expect(formatSql(sql, OPTIONS)).toBe('select\n  bind_0_,\n  #{a}\nfrom\n  t');
  });

  it.each([
    ['mysql', "select 'a # b' # note #{x}\nfrom t"],
    ['mysql', 'select /*+ MAX_EXECUTION_TIME(1000) */ a from `t`'],
    ['mariadb', 'insert into t (a) values (1) on duplicate key update a=-1'],
    ['postgresql', "select a->>'x', b::int, c @> '{}'::jsonb from t"],
    ['postgresql', 'select a from t where b ?| array[1] and c ?? ?'],
    ['postgresql', 'do $$ begin perform 1; end $$'],
    ['oracle', "select q'[it's]', a.b(+) from dual"],
    ['oracle', 'begin\n  x := 1;\nend;\n/\nselect 1 from dual'],
    ['sqlserver', "select top 1 [a b], N'가', @x from #tmp"],
    ['sqlserver', 'select 1\nGO\nselect 2'],
    ['sqlite', 'insert or replace into t values (?, 1e-5)'],
  ] as [Dialect, string][])('never damages SQL of %s: %s', (dialect, sql) => {
    const options = { ...OPTIONS, dialect };
    const error = errorOf(() => formatSql(sql, options));
    if (error) {
      // Refusing is fine, changing the meaning is not
      expect(['syntax', 'notPreserved']).toContain(error[0]);
      return;
    }
    const formatted = formatSql(sql, options);
    expect(formatted.replace(/\s/g, '')).toBe(sql.replace(/\s/g, ''));
    expect(formatSql(formatted, options)).toBe(formatted);
  });

  it('formats PL/SQL blocks with ranges', () => {
    const sql = 'begin for i in 1..10 loop v:=v+i; end loop; end;';
    const formatted = formatSql(sql, { ...OPTIONS, dialect: 'oracle' });
    expect(formatted).toContain('1..10');
    expect(formatted.replace(/\s/g, '')).toBe(sql.replace(/\s/g, ''));
    expect(formatted.split('\n').length).toBeGreaterThan(3);
  });

  it('refuses output in which the formatter broke something', () => {
    // sql-formatter writes "b - > > 'x'" for SQL Server
    expect(
      errorOf(() =>
        formatSql("select 1,\n b->>'x' from t", { ...OPTIONS, dialect: 'sqlserver' })
      )
    ).toEqual(['notPreserved', 2]);
    // and puts strings on one line that PostgreSQL joins only on two
    expect(
      errorOf(() =>
        formatSql("select 'a'\n'b'", { ...OPTIONS, dialect: 'postgresql' })
      )
    ).toEqual(['notPreserved', 2]);
  });

  it('refuses commands of client programs', () => {
    expect(errorOf(() => formatSql('select 1;\nDELIMITER //', OPTIONS))).toEqual([
      'notPreserved',
      2,
    ]);
    expect(
      errorOf(() => formatSql('\\d t', { ...OPTIONS, dialect: 'postgresql' }))
    ).toEqual(['notPreserved', 1]);
  });

  it('explains tags of a mapper, syntax errors and open quotes', () => {
    expect(
      errorOf(() => formatSql('select 1 <if test="a">b</if>', OPTIONS))
    ).toEqual(['xmlTags', undefined]);
    expect(errorOf(() => formatSql('select (1\nfrom t', OPTIONS))?.[0]).toBe(
      'syntax'
    );
    expect(errorOf(() => formatSql("select 'a", OPTIONS))).toEqual(['unclosed', 1]);
  });
});

describe('findDamage', () => {
  const find = (
    before: string,
    after: string,
    dialect: Dialect = 'postgresql',
    keywordCase: FormatOptions['keywordCase'] = 'preserve'
  ) => findDamage(before, after, { dialect, keywordCase });

  it('accepts other spaces, line breaks and case of keywords', () => {
    expect(find('a=-1 and t . *', 'a = -1\nand t.*')).toBe(-1);
    expect(find('/* a\n   b */ x', '/* a\n b */\nx')).toBe(-1);
    expect(find('select a', 'SELECT a', 'mysql', 'upper')).toBe(-1);
  });

  it.each([
    ['select a', 'SELECT a', 0],
    ['a <> b', 'a < > b', 3],
    ['a b', 'a', 2],
    ['a', 'a b', 1],
    ["n'x'", "n 'x'", 1],
    ["x 'a'", 'x a', 2],
    [':a', ': a', 1],
    ['a <@ b', 'a < @ b', 3],
  ])('finds the change from %s to %s', (before, after, position) => {
    expect(find(before, after)).toBe(position);
  });

  it('checks lines that end a batch', () => {
    expect(find('a\nGO\nb', 'a GO b', 'sqlserver')).toBe(2);
    expect(find('a\nGO\nb', 'a\nGO b', 'sqlserver')).toBe(2);
    expect(find('a;\n/\nb', 'a; / b', 'oracle')).toBe(3);
    expect(find("'a'@'b'", "'a' @'b'", 'mysql')).toBe(3);
  });
});

describe('minifySql', () => {
  it.each([
    ['mysql', 'select  a ,\n b -- note\nfrom t # x\n;', 'select a,b from t;'],
    ['mysql', 'select count (*) , ( 1 )', 'select count (*),(1)'],
    ['mysql', '/*!40101 set x */ /* y */ select 1', '/*!40101 set x */ select 1'],
    ['oracle', 'select --+ full(t)\n a from t', 'select --+ full(t)\na from t'],
    ['oracle', 'end;\n/\nselect 1', 'end;\n/\nselect 1'],
    ['postgresql', "select 'a'\n  'b'", "select 'a'\n'b'"],
    ['sqlserver', 'select 1\nGO\nselect 2', 'select 1\nGO\nselect 2'],
    ['mysql', "a = #{id}  and b = '  x  '", "a = #{id} and b = '  x  '"],
    ['mysql', 'a/* x */b', 'a b'],
  ] as [Dialect, string, string][])('minifies %s: %s', (dialect, sql, expected) => {
    expect(minifySql(sql, dialect)).toBe(expected);
  });

  it('refuses tags of a mapper', () => {
    expect(errorOf(() => minifySql('<if test="a">b</if>', 'mysql'))?.[0]).toBe(
      'xmlTags'
    );
  });
});
