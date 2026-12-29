// Puts the values of a MyBatis log back into its statements. BaseJdbcLogger
// writes these lines, with more "=" for nested queries:
//   ==>  Preparing: select * from user where id = ? and name = ?
//   ==> Parameters: 1(Long), kim(String)
// It removes line breaks from the statement and does not escape the values.
import { isMySql, SqlError, tokenize, type Dialect } from './tokenizer';

export type RestoreIssueCode =
  // Errors: the statement is not restored
  | 'countMismatch'
  | 'commentHidesRest'
  | 'missingParameters'
  | 'missingStatement'
  | 'unreadableValues'
  | 'unclosed'
  // Warnings: the statement is restored, but may be wrong
  | 'ambiguousValues'
  | 'unclearPair'
  | 'notInLog'
  | 'notFormatted';

export interface RestoreIssue {
  code: RestoreIssueCode;
  /** Number of "?" in the statement */
  expected?: number;
  /** Number of values in the log */
  found?: number;
  /** Java type */
  type?: string;
}

export interface RestoredStatement {
  /** Statement with values, or null after an error */
  sql: string | null;
  /** Line of the log or, without a log, 1 */
  line: number;
  error?: RestoreIssue;
  warnings: RestoreIssue[];
}

export interface LogValue {
  text: string;
  /** Simple name of the Java class; null for null */
  type: string | null;
}

const INTEGER_TYPES = new Set([
  'Byte',
  'Short',
  'Integer',
  'Long',
  'BigInteger',
  'AtomicInteger',
  'AtomicLong',
]);
const DECIMAL_TYPES = new Set(['Float', 'Double', 'BigDecimal']);
/** What toString() of a class can look like, to rule out wrong readings */
const SHAPES: Record<string, RegExp> = {
  Boolean: /^(?:true|false)$/,
  Character: /^[\s\S]{1,2}$/,
  Timestamp: /^[-+]?\d{4,}-\d\d-\d\d \d\d:\d\d:\d\d(?:\.\d+)?$/,
  Time: /^\d\d:\d\d:\d\d$/,
  LocalDate: /^[-+]?\d{4,}-\d\d-\d\d$/,
  LocalTime: /^\d\d:\d\d(?::\d\d(?:\.\d+)?)?$/,
  LocalDateTime: /^[-+]?\d{4,}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?$/,
  UUID: /^[\da-f]+(?:-[\da-f]+){4}$/i,
};
const INTEGER = /^[-+]?\d+$/;
const DECIMAL = /^[-+]?\d+(?:\.\d+)?(?:E[-+]?\d+)?$/i;
const NOT_A_NUMBER = /^(?:NaN|-?Infinity)$/;

function isPossible({ text, type }: LogValue): boolean {
  if (type === null) return true;
  if (INTEGER_TYPES.has(type)) return INTEGER.test(text);
  if (DECIMAL_TYPES.has(type)) return DECIMAL.test(text) || NOT_A_NUMBER.test(text);
  return Object.hasOwn(SHAPES, type) ? SHAPES[type].test(text) : true;
}

const TYPE_AT_END = /\(([\p{L}\p{N}_$/]*(?:\[\])*)\)$/u;
/** Same, followed by the next value or the end */
const TYPE = /\([\p{L}\p{N}_$/]*(?:\[\])*\)(?=, |$)/gu;

function readValue(text: string): LogValue | null {
  if (text === 'null') return { text, type: null };
  const match = TYPE_AT_END.exec(text);
  if (!match) return null;
  const value = { text: text.slice(0, match.index), type: match[1] };
  return isPossible(value) ? value : null;
}

/** Positions at which a value can end */
function findEnds(text: string): number[] {
  const ends: number[] = [];
  let start = 0;
  TYPE.lastIndex = 0;
  let type = TYPE.exec(text);
  while (start <= text.length) {
    if (/^null(?:, |$)/.test(text.slice(start, start + 6))) {
      ends.push(start + 4);
      start += 6;
      continue;
    }
    while (type && type.index < start) type = TYPE.exec(text);
    if (!type) break;
    ends.push(type.index + type[0].length);
    start = ends.at(-1)! + 2;
  }
  return ends;
}

/** Above this number of additional separators, a list is not worth a search */
const MAX_EXTRA = 60;

export interface ValueReading {
  /** A way to read the list with the expected number of values, if any */
  values: LogValue[] | null;
  isAmbiguous: boolean;
  /** Number of values if every possible separator is one */
  found: number;
}

/**
 * Reads "1(Long), kim(String), null". A value may contain ", " or "(String)"
 * itself, so this looks for all ways to read exactly `count` values.
 */
export function readValues(text: string, count: number): ValueReading {
  const list = text.trimEnd();
  if (!list) return { values: count ? null : [], isAmbiguous: false, found: 0 };

  const ends = findEnds(list);
  const found = ends.length;
  const none = { values: null, isAmbiguous: false, found };
  const extra = found - count;
  if (ends.at(-1) !== list.length || count === 0 || extra < 0 || extra > MAX_EXTRA) {
    return none;
  }

  // ways[e][s]: ways to read the text up to ends[e] when s ends before it are
  // part of values. Two are enough to know that it is ambiguous.
  type Way = { ways: number; from: number; value: LogValue };
  const table: (Way | undefined)[][] = ends.map(() => []);
  ends.forEach((end, e) => {
    for (let from = Math.max(-1, e - 1 - extra); from < e; from++) {
      const start = from < 0 ? 0 : ends[from] + 2;
      const value = readValue(list.slice(start, end));
      if (!value) continue;
      const skipped = e - from - 1;
      const before = from < 0 ? [{ ways: 1 }] : table[from];
      for (let s = 0; s + skipped <= extra; s++) {
        const ways = before[s]?.ways;
        if (!ways) continue;
        const known = table[e][s + skipped];
        table[e][s + skipped] = known
          ? { ...known, ways: 2 }
          : { ways, from, value };
      }
    }
  });

  let way = table[found - 1][extra];
  if (!way) return none;
  const isAmbiguous = way.ways > 1;
  const values: LogValue[] = [];
  let skipped = extra;
  let e = found - 1;
  while (way) {
    values.unshift(way.value);
    skipped -= e - way.from - 1;
    e = way.from;
    way = e < 0 ? undefined : table[e][skipped];
  }
  return { values, isAmbiguous, found };
}

function quote(text: string, dialect: Dialect): string {
  const escaped = isMySql(dialect) ? text.replaceAll('\\', '\\\\') : text;
  // Without N, SQL Server replaces letters that its code page does not have
  const prefix =
    dialect === 'sqlserver' && /[^\0-\x7f]/.test(text) ? 'N' : '';
  return `${prefix}'${escaped.replaceAll("'", "''")}'`;
}

/** An object without its own toString(), such as a stream or a byte[] */
const isOnlyReference = ({ text, type }: LogValue) =>
  type !== null &&
  !/^(?:String|Character)$/.test(type) &&
  (/^(?:\[+[A-Z]|[\w.$/]+)[^@\s]*@[\da-f]+$/.test(text) || /Array$/.test(type));

export function toLiteral({ text, type }: LogValue, dialect: Dialect): string {
  if (type === null) return 'NULL';
  const isNumber = INTEGER_TYPES.has(type) || DECIMAL_TYPES.has(type);
  if (isNumber && !NOT_A_NUMBER.test(text)) return text;
  if (type === 'Boolean') {
    // These have no TRUE and FALSE in SQL
    if (dialect !== 'oracle' && dialect !== 'sqlserver') return text.toUpperCase();
    return text === 'true' ? '1' : '0';
  }
  return quote(text, dialect);
}

interface StatementParts {
  /** The statement between its "?" */
  parts: string[];
  hasLineComment: boolean;
}

function splitAtParameters(sql: string, dialect: Dialect): StatementParts {
  const tokens = tokenize(sql, dialect);
  const parts = [''];
  let hasLineComment = false;
  for (let i = 0; i < tokens.length; i++) {
    const { type, text } = tokens[i];
    if (type === 'comment' && /^(?:--|#)/.test(text)) hasLineComment = true;
    if (type !== 'symbol' || text !== '?') {
      parts[parts.length - 1] += text;
    } else if (dialect === 'postgresql' && tokens[i + 1]?.text === '?') {
      // The PostgreSQL driver sends ?? as the operator ?
      parts[parts.length - 1] += '?';
      i++;
    } else {
      parts.push('');
    }
  }
  return { parts, hasLineComment };
}

/**
 * Fills the statement.
 * @param more - lines after the values, which belong to them if a value
 *   contains line breaks
 */
function fill(
  sql: string,
  line: number,
  values: string,
  more: string[],
  dialect: Dialect
): RestoredStatement {
  let statement: StatementParts;
  try {
    statement = splitAtParameters(sql, dialect);
  } catch (error) {
    if (!(error instanceof SqlError)) throw error;
    return { sql: null, line, error: { code: 'unclosed' }, warnings: [] };
  }
  const { parts, hasLineComment } = statement;
  const expected = parts.length - 1;

  const first = readValues(values, expected);
  let reading = first;
  let list = values;
  for (let i = 0; !reading.values && i < more.length; i++) {
    list += `\n${more[i]}`;
    reading = readValues(list, expected);
  }
  if (!reading.values) {
    const { found } = first;
    const code = hasLineComment
      ? 'commentHidesRest'
      : found === expected || (!found && values.trim())
        ? 'unreadableValues'
        : 'countMismatch';
    return { sql: null, line, error: { code, expected, found }, warnings: [] };
  }

  const warnings: RestoreIssue[] = [];
  if (reading.isAmbiguous) {
    warnings.push({ code: 'ambiguousValues', expected, found: reading.found });
  }
  const references = reading.values.filter(isOnlyReference);
  for (const type of new Set(references.map((value) => value.type!))) {
    warnings.push({ code: 'notInLog', type });
  }
  const restored = reading.values.reduce((text, value, index) => {
    const literal = toLiteral(value, dialect);
    // "a-?" with -1 must not become the comment "a--1"
    const gap = text.endsWith('-') && literal.startsWith('-') ? ' ' : '';
    return text + gap + literal + parts[index + 1];
  }, parts[0]);
  return { sql: restored.trim(), line, warnings };
}

const LOG_LINE =
  /^(.*?)(?:=+>\s+|^\s*)(Preparing|Parameters|Executing):(?:\s(.*))?$/;
const RESULT_LINE = /<=+\s+(?:Total|Updates|Columns|Row):/;
/** Starts of lines that are certainly not the rest of a value */
const LOG_RECORD =
  /^\s*(?:\[?\d{4}[-/.]\d\d[-/.]\d\d[T\s]|\[?\d\d:\d\d:\d\d|\[?(?:TRACE|DEBUG|INFO|WARN|ERROR)\b|(?:Creating a new|Closing non|Releasing|Registering|Transaction) .*SqlSession|JDBC Connection \[)/;
const TIME =
  /\d{4}[-/.]\d\d[-/.]\d\d(?:[T\s]+\d\d:\d\d(?::\d\d)?(?:[.,]\d+)?)?(?:Z|[-+]\d\d:?\d\d)?|\d\d:\d\d:\d\d(?:[.,]\d+)?/g;
const LEVEL = /^(?:TRACE|DEBUG|INFO|WARN|ERROR)$/;

/** What the lines of one thread have in common: the prefix without the time */
const getThread = (prefix: string) =>
  prefix.replace(TIME, '').replace(/\s+/g, ' ').trim();

/** Whether the prefix names a thread, as in [nio-8080-exec-1] */
const hasThread = (thread: string) =>
  [...thread.matchAll(/\[([^[\]]*)\]/g)].some(
    ([, name]) => name.trim() !== '' && !LEVEL.test(name.trim())
  );

interface Preparing {
  sql: string;
  line: number;
  thread: string;
  /** Results, in the order of the log */
  results: RestoredStatement[];
  isUnclear: boolean;
}

export const isLog = (text: string) =>
  text.split(/\r?\n/).some((line) => LOG_LINE.test(line));

const MAX_VALUE_LINES = 100;
/** Statements to try if nothing else tells which one the values belong to */
const MAX_CANDIDATES = 20;

/** Restores all statements of a log in the order in which they were prepared */
function restoreLog(
  log: string,
  separateValues: string,
  dialect: Dialect
): RestoredStatement[] {
  const lines = log.split(/\r?\n/);
  const statements: Preparing[] = [];
  const orphans: RestoredStatement[] = [];

  lines.forEach((content, index) => {
    const match = LOG_LINE.exec(content);
    if (!match) return;
    const [, prefix, kind, text = ''] = match;
    const thread = getThread(prefix);
    const line = index + 1;
    if (kind !== 'Parameters') {
      const sql = text.trim();
      const results =
        kind === 'Executing' ? [fill(sql, line, '', [], dialect)] : [];
      statements.push({ sql, line, thread, results, isUnclear: false });
      return;
    }

    const more: string[] = [];
    for (const next of lines.slice(index + 1, index + 1 + MAX_VALUE_LINES)) {
      if (LOG_LINE.test(next) || RESULT_LINE.test(next) || LOG_RECORD.test(next)) {
        break;
      }
      more.push(next);
    }
    const waiting = statements.filter(({ results }) => !results.length);
    let own = statements.filter((statement) => statement.thread === thread);
    // Some prefixes have a counter; without another candidate it is no problem
    if (!own.length && waiting.length) own = waiting;
    if (!own.length) {
      orphans.push({
        sql: null,
        line,
        error: { code: 'missingStatement' },
        warnings: [],
      });
      return;
    }

    let statement = own.at(-1)!;
    const candidates = own
      .filter((other) => !other.results.length || other === statement)
      .slice(-MAX_CANDIDATES);
    if (candidates.length > 1 && !hasThread(thread)) {
      // Several threads wrote into this log and nothing tells them apart
      candidates.forEach((candidate) => (candidate.isUnclear = true));
      statement =
        candidates.find(
          ({ sql }) => fill(sql, line, text, more, dialect).sql !== null
        ) ?? statement;
    }
    const result = fill(statement.sql, statement.line, text, more, dialect);
    if (statement.isUnclear) result.warnings.push({ code: 'unclearPair' });
    statement.results.push(result);
  });

  const waiting = statements.filter(({ results }) => !results.length);
  for (const { sql, line, results } of waiting) {
    const values = waiting.length === 1 ? separateValues : '';
    const result = fill(sql, line, ...splitLines(values), dialect);
    if (result.error?.code === 'countMismatch' && !values.trim()) {
      result.error = {
        code: 'missingParameters',
        expected: result.error.expected,
      };
    }
    results.push(result);
  }
  return [...statements.flatMap(({ results }) => results), ...orphans].sort(
    (a, b) => a.line - b.line
  );
}

const splitLines = (values: string): [string, string[]] => {
  const [first, ...more] = values.trim().split(/\r?\n/);
  return [first, more];
};

/** Statement and values pasted without the log */
function restoreSingle(
  sql: string,
  values: string,
  dialect: Dialect
): RestoredStatement {
  const result = fill(sql.trim(), 1, ...splitLines(values), dialect);
  if (result.error?.code === 'countMismatch' && !values.trim()) {
    result.error = { code: 'missingParameters', expected: result.error.expected };
  }
  return result;
}

/** Values of the second field, which may still have the start of the log line */
function readSeparateValues(values: string): string[] {
  const lists: string[] = [];
  for (const line of values.split(/\r?\n/)) {
    const match = LOG_LINE.exec(line);
    if (match?.[2] === 'Parameters') lists.push(match[3] ?? '');
    else if (lists.length) lists[lists.length - 1] += `\n${line}`;
    else lists.push(line);
  }
  return lists.filter((list, index) => list.trim() || index === 0);
}

/**
 * @param text - a log, or one statement
 * @param values - parameters that are not part of the text
 */
export function restoreStatements(
  text: string,
  values: string,
  dialect: Dialect
): RestoredStatement[] {
  if (!text.trim()) return [];
  const lines = text.split(/\r?\n/);
  const kinds = lines.map((line) => LOG_LINE.exec(line)?.[2]);
  const start = kinds.indexOf('Parameters');
  const hasStatement = lines.slice(0, start).join('').trim() !== '';
  if (kinds.some((kind) => kind && (kind !== 'Parameters' || !hasStatement))) {
    return restoreLog(text, readSeparateValues(values).join('\n'), dialect);
  }
  // A statement copied from elsewhere, followed by the line with the values
  const [sql, own] =
    start > 0
      ? [lines.slice(0, start).join('\n'), lines.slice(start).join('\n')]
      : [text, values];
  return readSeparateValues(own).map((list) => restoreSingle(sql, list, dialect));
}
