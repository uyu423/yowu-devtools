// Puts the values of Hibernate's bind log back into its statements:
//   org.hibernate.SQL : select ... (or "Hibernate: select ..." of show_sql)
//   binding parameter [1] as [VARCHAR] - [kim]        Hibernate 5
//   binding parameter (1:VARCHAR) <- [kim]            Hibernate 6 and later
// A batch logs the statement once and then one set of values for each row.
import {
  getThreadNames,
  getThreadWithoutLogger,
  hasThread,
  isRecordStart,
  type LogEntry,
} from './logLines';
import {
  DECIMAL,
  joinLiterals,
  NOT_A_NUMBER,
  quote,
  toLiteral,
  tryToSplit,
  type RestoredStatement,
  type RestoreIssue,
  type StatementParts,
} from './statement';
import type { Dialect } from './tokenizer';

export type HibernateEvent =
  | { kind: 'sql'; sql: string; line: number; thread: string }
  | {
      kind: 'value';
      index: number;
      /** JDBC type */
      type: string;
      text: string;
      line: number;
      thread: string;
    };

/** A part of the log which starts in the line that was asked for */
export interface Found<T> {
  /** Position in the line */
  at: number;
  /** Reads the record; `end` is its last line */
  read: () => { item: T; end: number };
}

const VALUE =
  /binding parameter (?:\[(\d+)\] as \[(\w+)\] - |\((\d+):(\w+)\) <- )\[/;
/**
 * What can be before the message. Otherwise it is a text that only contains
 * these words, such as a value in a line of another format.
 */
const VALUE_PREFIX = /(?:^|BasicBinder|\bbind|\bTRACE|\])\s*(?:--?|:)?\s*$/;
const SQL_LOGGER =
  /(?:org\.hibernate|o\.h(?:ibernate)?)\.SQL(?![\w.])\s*(?:--?|[:\]])(?:\s|$)/;
const SHOW_SQL = /^\s*Hibernate:(?:\s|$)/;

const MAX_LINES = 1000;

function matchValue(line: string) {
  const match = VALUE.exec(line);
  if (!match) return null;
  const prefix = line.slice(0, match.index);
  return VALUE_PREFIX.test(prefix) ? { match, prefix } : null;
}

/**
 * Whether a line without a time is the next value: its prefix is like the one
 * of this value, and its number follows
 */
function isNextValue(line: string, prefix: string, number: number) {
  const next = matchValue(line);
  if (!next) return false;
  const following = Number(next.match[1] ?? next.match[3]);
  const shape = (text: string) => text.replace(/\d+/g, '0');
  return (
    (following === 1 || following === number + 1) &&
    shape(next.prefix) === shape(prefix)
  );
}

/** A value ends with "]" before the next record */
function readValue(
  lines: string[],
  index: number,
  start: number,
  isEnd: (line: string) => boolean
) {
  let firstEnd = -1;
  const limit = Math.min(lines.length, index + MAX_LINES);
  for (let end = index; end < limit; end++) {
    const line = end === index ? lines[end].slice(start) : lines[end];
    if (!line.trimEnd().endsWith(']')) continue;
    if (firstEnd < 0) firstEnd = end;
    let next = end + 1;
    while (next < lines.length && !lines[next].trim()) next++;
    if (next >= lines.length || isEnd(lines[next])) {
      firstEnd = end;
      break;
    }
  }
  const end = firstEnd < 0 ? index : firstEnd;
  const text = [lines[index].slice(start), ...lines.slice(index + 1, end + 1)]
    .join('\n')
    .trimEnd();
  return { text: firstEnd < 0 ? text : text.slice(0, -1), end };
}

/**
 * @param isStdout - after show_sql only indented lines are certainly part of
 *   the statement, because other output has no prefix either
 */
function readSql(
  lines: string[],
  index: number,
  first: string,
  isStdout: boolean
) {
  const isFormatted = !first.trim();
  let end = index;
  while (end + 1 < lines.length && end - index < MAX_LINES) {
    const next = lines[end + 1];
    if (isRecordStart(next) || matchValue(next)) break;
    if (!next.trim()) {
      if (!isFormatted) break;
    } else if (isStdout && !/^\s/.test(next)) break;
    end++;
  }
  const sql = [first, ...lines.slice(index + 1, end + 1)].join('\n').trim();
  return { sql, end };
}

export function findHibernate(
  lines: string[],
  index: number
): Found<HibernateEvent> | null {
  const content = lines[index];
  const line = index + 1;

  const value = matchValue(content);
  if (value) {
    const { match, prefix } = value;
    const [all, index5, type5, index6, type6] = match;
    const number = Number(index5 ?? index6);
    return {
      at: match.index,
      read: () => {
        const { text, end } = readValue(
          lines,
          index,
          match.index + all.length,
          (next) => isRecordStart(next) || isNextValue(next, prefix, number)
        );
        const item: HibernateEvent = {
          kind: 'value',
          index: number,
          type: (type5 ?? type6).toUpperCase(),
          text,
          line,
          thread: getThreadWithoutLogger(prefix),
        };
        return { item, end };
      },
    };
  }

  const logger = SQL_LOGGER.exec(content);
  const match = logger ?? SHOW_SQL.exec(content);
  if (!match) return null;
  return {
    at: match.index,
    read: () => {
      const rest = content.slice(match.index + match[0].length);
      const { sql, end } = readSql(lines, index, rest, !logger);
      const thread = logger
        ? getThreadWithoutLogger(content.slice(0, match.index))
        : '';
      return { item: { kind: 'sql', sql, line, thread }, end };
    },
  };
}

const NUMERIC = /^(?:TINYINT|SMALLINT|INTEGER|BIGINT|FLOAT|REAL|DOUBLE|NUMERIC|DECIMAL)$/;
const ENUM_AS_NUMBER = /^(?:TINYINT|SMALLINT|INTEGER|BIGINT)$/;
const BINARY = /BINARY|BLOB/;
const BYTES = /^\[(?:-?\d+(?:, -?\d+)*)?\]$/;
const UUID = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const TEMPORAL = /^(?:DATE|TIME)/;
/** A time, alone or after a date; not the offset of a zone */
const WITHOUT_SECONDS =
  /^((?:[-+]?\d{4,}-\d\d-\d\d[T ])?\d\d:\d\d)(?![:\d])/;
/** toString() of java.util.Date */
const JAVA_DATE =
  /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d\d) (\d\d:\d\d:\d\d) \S+ (\d{4})$/;
const MONTHS = 'JanFebMarAprMayJunJulAugSepOctNovDec';

/** Java bytes are signed */
const toHex = (bytes: string) =>
  (bytes.match(/-?\d+/g) ?? [])
    .map((byte) => (Number(byte) & 0xff).toString(16).padStart(2, '0'))
    .join('');

function toBinary(digits: string, dialect: Dialect) {
  const hex = digits.toUpperCase();
  if (dialect === 'postgresql') return `'\\x${hex}'`;
  if (dialect === 'oracle') return `HEXTORAW('${hex}')`;
  if (dialect === 'sqlserver') return `0x${hex}`;
  return `X'${hex}'`;
}

interface Literal {
  literal: string;
  warning?: RestoreIssue;
}

/** The JDBC type decides how a value is written, not the look of the value */
function toSqlLiteral(type: string, text: string, dialect: Dialect): Literal {
  // A string "null" looks the same; the log cannot tell them apart
  if (text === 'null') return { literal: 'NULL' };
  if (NUMERIC.test(type)) {
    if (DECIMAL.test(text)) return { literal: text };
    const literal = quote(text, dialect);
    const isName =
      ENUM_AS_NUMBER.test(type) &&
      !NOT_A_NUMBER.test(text) &&
      /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(text);
    return isName
      ? { literal, warning: { code: 'enumName', type } }
      : { literal };
  }
  if (type === 'BOOLEAN' || type === 'BIT') {
    if (/^(?:true|false)$/.test(text)) {
      return { literal: toLiteral({ text, type: 'Boolean' }, dialect) };
    }
    return { literal: DECIMAL.test(text) ? text : quote(text, dialect) };
  }
  if (BINARY.test(type)) {
    if (BYTES.test(text)) return { literal: toBinary(toHex(text), dialect) };
    // Hibernate 5 stores a UUID as its 16 bytes, in the order of the digits
    if (UUID.test(text)) {
      return { literal: toBinary(text.replaceAll('-', ''), dialect) };
    }
    // Such as toString() of a serialized object: the bytes are not in the log
    return {
      literal: quote(text, dialect),
      warning: { code: 'notInLog', type },
    };
  }
  if (type.endsWith('CLOB') && /^[\w.$]+@[\da-f]+$/.test(text)) {
    return {
      literal: quote(text, dialect),
      warning: { code: 'notInLog', type },
    };
  }
  if (!TEMPORAL.test(type)) return { literal: quote(text, dialect) };

  const date = JAVA_DATE.exec(text);
  if (date) {
    const [, name, day, time, year] = date;
    const month = String(MONTHS.indexOf(name) / 3 + 1).padStart(2, '0');
    return {
      literal: quote(`${year}-${month}-${day} ${time}`, dialect),
      warning: { code: 'noFraction' },
    };
  }
  // No database reads the name of a zone, several need the seconds that
  // java.time leaves out if they are 0, and Oracle does not read the "T"
  let iso = text
    .replace(/\[[^[\]]*\]$/, '')
    .replace(WITHOUT_SECONDS, '$1:00');
  if (dialect === 'oracle') iso = iso.replace(/(\d)T(?=\d\d:)/, '$1 ');
  return { literal: quote(iso, dialect) };
}

interface Statement {
  sql: string;
  line: number;
  thread: string;
  parsed: StatementParts | null;
  /** One for each set of values */
  results: RestoredStatement[];
  isUnclear: boolean;
}

type Value = Extract<HibernateEvent, { kind: 'value' }>;

const failed = (
  line: number,
  error: RestoreIssue
): RestoredStatement => ({ sql: null, line, error, warnings: [] });

const countParameters = ({ parsed }: Statement) =>
  parsed ? parsed.parts.length - 1 : 0;

/** Whether the set has the values 1 to n for the n parameters */
function fits(statement: Statement, values: Map<number, Value>) {
  const expected = countParameters(statement);
  if (values.size !== expected) return false;
  for (let i = 1; i <= expected; i++) if (!values.has(i)) return false;
  return true;
}

function fill(
  statement: Statement,
  values: Map<number, Value>,
  dialect: Dialect
): RestoredStatement {
  const { parsed, line } = statement;
  if (!parsed) return failed(line, { code: 'unclosed' });
  const expected = countParameters(statement);
  // Values may be missing, but none may be at a position without a parameter
  if ([...values.keys()].some((index) => index < 1 || index > expected)) {
    return failed(line, {
      code: 'countMismatch',
      expected,
      found: values.size,
    });
  }
  const warnings = new Map<string, RestoreIssue>();
  if (values.size < expected) {
    const missing = expected - values.size;
    warnings.set('unbound', { code: 'unbound', expected: missing });
  }
  const literals = parsed.parts.slice(1).map((_, i) => {
    const value = values.get(i + 1);
    if (!value) return '?';
    const { literal, warning } = toSqlLiteral(value.type, value.text, dialect);
    if (warning) warnings.set(`${warning.code} ${warning.type}`, warning);
    return literal;
  });
  return {
    sql: joinLiterals(parsed.parts, literals),
    line,
    warnings: [...warnings.values()],
  };
}

/** Statements to try if nothing else tells which one the values belong to */
const MAX_CANDIDATES = 20;

interface Thread {
  last: Statement;
  /** Statements with parameters that have no values so far */
  waiting: Statement[];
}

/** @param events - in the order of the log */
export function restoreHibernate(
  events: HibernateEvent[],
  dialect: Dialect
): LogEntry[] {
  const statements: Statement[] = [];
  const orphans: LogEntry[] = [];
  const threads = new Map<string, Thread>();
  /** Sets of values that may still grow */
  const open = new Map<string, Map<number, Value>>();
  let latest: Thread | undefined;

  const assign = (thread: string) => {
    const values = open.get(thread);
    if (!values) return;
    open.delete(thread);
    const { line } = values.values().next().value!;
    // show_sql writes no thread names. Some prefixes have a counter; without
    // another candidate it is no problem
    const own =
      threads.get(thread) ??
      threads.get('') ??
      (latest?.waiting.length ? latest : undefined);
    if (!own) {
      const result = failed(line, { code: 'missingStatement' });
      orphans.push({ result, source: '', thread });
      return;
    }
    let statement = own.last;
    const candidates = own.waiting.slice(-MAX_CANDIDATES);
    if (!candidates.includes(statement)) candidates.push(statement);
    if (candidates.length > 1 && !hasThread(statement.thread)) {
      // Several threads wrote into this log and nothing tells them apart
      candidates.forEach((candidate) => (candidate.isUnclear = true));
      statement =
        candidates.find((candidate) => fits(candidate, values)) ?? statement;
    }
    // The error is already among the results
    if (!statement.parsed) return;
    const result = fill(statement, values, dialect);
    if (statement.isUnclear) result.warnings.push({ code: 'unclearPair' });
    statement.results.push(result);
    const position = own.waiting.lastIndexOf(statement);
    if (position >= 0) own.waiting.splice(position, 1);
  };

  for (const event of events) {
    const { thread } = event;
    if (event.kind === 'value') {
      if (open.get(thread)?.has(event.index)) assign(thread);
      let values = open.get(thread);
      if (!values) open.set(thread, (values = new Map()));
      values.set(event.index, event);
      continue;
    }

    // A statement ends the sets before it
    if (getThreadNames(thread).length) {
      assign(thread);
      assign('');
    } else {
      [...open.keys()].forEach(assign);
    }
    const { sql, line } = event;
    const parsed = tryToSplit(sql, dialect);
    const statement: Statement = {
      sql,
      line,
      thread,
      parsed,
      results: [],
      isUnclear: false,
    };
    statements.push(statement);
    let own = threads.get(thread);
    if (!own) threads.set(thread, (own = { last: statement, waiting: [] }));
    own.last = statement;
    latest = own;
    if (countParameters(statement)) own.waiting.push(statement);
    else statement.results.push(fill(statement, new Map(), dialect));
  }
  [...open.keys()].forEach(assign);

  return [
    ...statements.flatMap((statement) => {
      const { sql, line, thread, results } = statement;
      const all = results.length
        ? results
        : [
            failed(line, {
              code: 'missingBindings',
              expected: countParameters(statement),
            }),
          ];
      return all.map((result) => ({ result, source: sql, thread }));
    }),
    ...orphans,
  ];
}
