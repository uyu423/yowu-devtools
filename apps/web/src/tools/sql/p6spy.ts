// Reads p6spy's SingleLineFormat and MultiLineFormat, which have the statement
// twice: as it was prepared and with the values.
//   time|ms|category|connection N|url ...|select ?|select 'a'
//   #time | took 0ms | statement | connection 1| url ...
//   select ?
//   select 'a';
// p6spy puts the values at every "?", also at one in a string or comment, so
// the values are taken out again and put at the parameters.
import type { Found } from './hibernate';
import {
  getThreadWithoutLogger,
  isRecordStart,
  P6_MULTI,
  P6_SINGLE,
  type LogEntry,
} from './logLines';
import {
  joinLiterals,
  toLiteral,
  tryToSplit,
  type LogValue,
} from './statement';
import type { Dialect } from './tokenizer';

const NUMBER = /-?(?:\d+(?:\.\d+)?(?:E-?\d+)?|Infinity)|NaN|NULL|true|false/y;

/**
 * The value that p6spy wrote at `start`, followed by `next`
 * @returns the value and the position after it
 */
function readLiteral(
  filled: string,
  start: number,
  next: string
): [LogValue, number] | null {
  if (filled[start] !== "'") {
    NUMBER.lastIndex = start;
    const text = NUMBER.exec(filled)?.[0];
    if (!text || !filled.startsWith(next, start + text.length)) return null;
    const type =
      text === 'NULL' ? null : /^[tf]/.test(text) ? 'Boolean' : 'BigDecimal';
    return [{ text, type }, start + text.length];
  }
  // Inside a string of the statement, the quote after the value is followed by
  // the quote of the statement, which looks like a doubled quote
  const isInString = next.startsWith("'");
  for (let end = filled.indexOf("'", start + 1); end >= 0; ) {
    const isDoubled = filled[end + 1] === "'";
    if ((!isDoubled || isInString) && filled.startsWith(next, end + 1)) {
      const text = filled.slice(start + 1, end).replaceAll("''", "'");
      return [{ text, type: 'String' }, end + 1];
    }
    end = filled.indexOf("'", end + (isDoubled ? 2 : 1));
  }
  return null;
}

/** The values at the "?" of the prepared statement, or null if it is another */
function readFilled(prepared: string, filled: string): LogValue[] | null {
  const parts = prepared.split('?');
  if (!filled.startsWith(parts[0])) return null;
  const values: LogValue[] = [];
  let position = parts[0].length;
  for (let i = 1; i < parts.length; i++) {
    const literal = readLiteral(filled, position, parts[i]);
    if (!literal) {
      // p6spy stops at the number of values; the other "?" stay
      const rest = `?${parts.slice(i).join('?')}`;
      return filled.slice(position) === rest ? values : null;
    }
    values.push(literal[0]);
    position = literal[1] + parts[i].length;
  }
  return position === filled.length ? values : null;
}

interface Statements {
  prepared: string;
  filled: string;
  values: LogValue[] | null;
}

/** Splits "prepared|filled", although both may contain the separator */
function splitStatements(text: string, separator: string): Statements | null {
  const read = (at: number): Statements | null => {
    const prepared = text.slice(0, at);
    const filled = text.slice(at + 1);
    // A Statement has no prepared text
    if (!prepared) return { prepared: filled, filled, values: null };
    const values = readFilled(prepared, filled);
    return values && { prepared, filled, values };
  };
  if (text.startsWith(separator)) return read(0);

  const parameter = text.indexOf('?');
  if (parameter < 0) {
    // Both are the same
    const half = (text.length - 1) / 2;
    return text[half] === separator ? read(half) : null;
  }
  const start = text.slice(0, parameter);
  for (
    let at = text.indexOf(separator, parameter);
    at >= 0;
    at = text.indexOf(separator, at + 1)
  ) {
    const result = text.startsWith(start, at + 1) ? read(at) : null;
    if (result) return result;
  }
  return null;
}

function restore(
  { prepared, filled, values }: Statements,
  dialect: Dialect
): string {
  const parts = tryToSplit(prepared, dialect)?.parts;
  const count = parts ? parts.length - 1 : 0;
  if (!parts || !values || values.length < count) return filled.trim();
  const literals = values
    .slice(0, count)
    .map((value) => toLiteral(value, dialect));
  return joinLiterals(parts, literals);
}

const MAX_LINES = 5000;

export type P6Item = LogEntry | null;

/** @returns null as item for records without a statement, such as commit */
export function findP6spy(
  lines: string[],
  index: number,
  dialect: Dialect
): Found<P6Item> | null {
  const content = lines[index];
  const single = P6_SINGLE.exec(content);
  const match = single ?? P6_MULTI.exec(content);
  if (!match) return null;
  const [header, category] = match;
  const hasStatement = category === 'statement' || category === 'batch';

  const entry = (text: string, separator: string): P6Item => {
    const statements = hasStatement ? splitStatements(text, separator) : null;
    if (!hasStatement || (statements && !statements.prepared.trim())) {
      return null;
    }
    // The time is before the header of the single line, and in the other
    const thread = getThreadWithoutLogger(
      content.slice(0, match.index).replace(/:?\s*\d{10,}\s*$/, '')
    );
    const line = index + 1;
    return {
      result: statements
        ? { sql: restore(statements, dialect), line, warnings: [] }
        : {
            sql: null,
            line,
            error: { code: 'unreadableValues' },
            warnings: [],
          },
      source: statements?.prepared ?? '',
      thread,
    };
  };

  return {
    at: match.index,
    read: () => {
      if (single) {
        const text = content.slice(match.index + header.length);
        return { item: entry(text, '|'), end: index };
      }
      // Up to the next record, if the statement before it has ended
      let end = index;
      let isComplete = false;
      while (end + 1 < lines.length && end - index < MAX_LINES) {
        const next = lines[end + 1];
        if (isComplete && isRecordStart(next)) break;
        end++;
        if (next.trim()) isComplete = next.trimEnd().endsWith(';');
      }
      const body = lines.slice(index + 1, end + 1).join('\n');
      const text = body.trimEnd().replace(/;$/, '');
      return { item: entry(text, '\n'), end };
    },
  };
}
