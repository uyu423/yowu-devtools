// Puts the values of a MyBatis log back into its statements. BaseJdbcLogger
// writes these lines, with more "=" for nested queries:
//   ==>  Preparing: select * from user where id = ? and name = ?
//   ==> Parameters: 1(Long), kim(String)
// It removes line breaks from the statement and does not escape the values.
import {
  getThread,
  hasThread,
  LOG_RECORD,
  MYBATIS_LINE,
  type LogEntry,
} from './logLines';
import {
  DECIMAL,
  DECIMAL_TYPES,
  INTEGER,
  INTEGER_TYPES,
  joinLiterals,
  NOT_A_NUMBER,
  toLiteral,
  tryToSplit,
  type LogValue,
  type RestoredStatement,
  type RestoreIssue,
} from './statement';
import type { Dialect } from './tokenizer';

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

/** An object without its own toString(), such as a stream or a byte[] */
const isOnlyReference = ({ text, type }: LogValue) =>
  type !== null &&
  !/^(?:String|Character)$/.test(type) &&
  (/^(?:\[+[A-Z]|[\w.$/]+)[^@\s]*@[\da-f]+$/.test(text) || /Array$/.test(type));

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
  const statement = tryToSplit(sql, dialect);
  if (!statement) {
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
  const literals = reading.values.map((value) => toLiteral(value, dialect));
  return { sql: joinLiterals(parts, literals), line, warnings };
}

const RESULT_LINE = /<=+\s+(?:Total|Updates|Columns|Row):/;

interface Preparing {
  sql: string;
  line: number;
  thread: string;
  /** Results, in the order of the log */
  results: RestoredStatement[];
  isUnclear: boolean;
}

const MAX_VALUE_LINES = 100;
/** Statements to try if nothing else tells which one the values belong to */
const MAX_CANDIDATES = 20;

/** Restores all statements of a log */
export function restoreMyBatis(
  lines: string[],
  separateValues: string,
  dialect: Dialect
): LogEntry[] {
  const statements: Preparing[] = [];
  const orphans: LogEntry[] = [];

  lines.forEach((content, index) => {
    const match = MYBATIS_LINE.exec(content);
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
      if (
        MYBATIS_LINE.test(next) ||
        RESULT_LINE.test(next) ||
        LOG_RECORD.test(next)
      ) {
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
        result: {
          sql: null,
          line,
          error: { code: 'missingStatement' },
          warnings: [],
        },
        source: '',
        thread,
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
  return [
    ...statements.flatMap(({ sql, thread, results }) =>
      results.map((result) => ({ result, source: sql, thread }))
    ),
    ...orphans,
  ];
}

const splitLines = (values: string): [string, string[]] => {
  const [first, ...more] = values.trim().split(/\r?\n/);
  return [first, more];
};

/** Statement and values pasted without the log */
export function restoreSingle(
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
export function readSeparateValues(values: string): string[] {
  const lists: string[] = [];
  for (const line of values.split(/\r?\n/)) {
    const match = MYBATIS_LINE.exec(line);
    if (match?.[2] === 'Parameters') lists.push(match[3] ?? '');
    else if (lists.length) lists[lists.length - 1] += `\n${line}`;
    else lists.push(line);
  }
  return lists.filter((list, index) => list.trim() || index === 0);
}
