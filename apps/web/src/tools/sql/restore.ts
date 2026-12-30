// Restores the statements of a log with their values. A log may have lines of
// MyBatis (mybatis.ts), Hibernate (hibernate.ts) and p6spy (p6spy.ts).
import {
  findHibernate,
  restoreHibernate,
  type Found,
  type HibernateEvent,
} from './hibernate';
import {
  getThreadNames,
  LOG_RECORD,
  MYBATIS_LINE,
  type LogEntry,
} from './logLines';
import {
  readSeparateValues,
  restoreMyBatis,
  restoreSingle,
} from './mybatis';
import { findP6spy, type P6Item } from './p6spy';
import type { RestoredStatement } from './statement';
import type { Dialect } from './tokenizer';

export { readValues, type ValueReading } from './mybatis';
export {
  toLiteral,
  type LogValue,
  type RestoredStatement,
  type RestoreIssue,
  type RestoreIssueCode,
} from './statement';

/** The record of Hibernate or p6spy that starts in a line, if any */
function findRecord(lines: string[], index: number, dialect: Dialect) {
  const p6spy = findP6spy(lines, index, dialect);
  const hibernate = findHibernate(lines, index);
  // A value of one kind may look like a line of another: the first one counts
  const found: Found<P6Item | HibernateEvent> | null =
    p6spy && (!hibernate || p6spy.at < hibernate.at) ? p6spy : hibernate;
  if (!found) return null;
  const myBatis = MYBATIS_LINE.exec(lines[index]);
  return myBatis && myBatis[1].length < found.at
    ? null
    : { ...found, isP6spy: found === p6spy };
}

interface Records {
  events: HibernateEvent[];
  p6spy: LogEntry[];
  hasRecords: boolean;
  /** The lines without the records, at the same positions */
  rest: string[];
}

function readRecords(lines: string[], dialect: Dialect): Records {
  const events: HibernateEvent[] = [];
  const p6spy: LogEntry[] = [];
  const rest = [...lines];
  let hasRecords = false;
  for (let i = 0; i < lines.length; i++) {
    const found = findRecord(lines, i, dialect);
    if (!found) continue;
    hasRecords = true;
    const { item, end } = found.read();
    if (found.isP6spy) {
      if (item) p6spy.push(item as LogEntry);
    } else {
      events.push(item as HibernateEvent);
    }
    // Still the start of a record, so that no value of MyBatis goes past it
    rest.fill('DEBUG', i, end + 1);
    i = end;
  }
  return { events, p6spy, hasRecords, rest };
}

// The last name in brackets is the thread; others may name the application
const isSameThread = (a: string, b: string) => {
  const first = getThreadNames(a).at(-1);
  const second = getThreadNames(b).at(-1);
  return !first || !second || first === second;
};

/** Leaves out the statements that p6spy shows as well */
function withoutRepeated(p6spy: LogEntry[], others: LogEntry[]): LogEntry[] {
  const getKey = ({ source }: LogEntry) => source.replace(/\s+/g, '');
  const p6 = new Set(p6spy);
  const all = [...others, ...p6spy].sort(
    (a, b) => a.result.line - b.result.line
  );
  const unmatched = new Map<string, LogEntry[]>();
  const repeated = new Set<LogEntry>();
  for (const entry of all) {
    const key = getKey(entry);
    let same = unmatched.get(key);
    if (!p6.has(entry)) {
      if (!same) unmatched.set(key, (same = []));
      same.push(entry);
      continue;
    }
    for (let i = (same?.length ?? 0) - 1; i >= 0; i--) {
      if (!isSameThread(same![i].thread, entry.thread)) continue;
      repeated.add(same![i]);
      same!.splice(i, 1);
      break;
    }
  }
  // Values without their statement: p6spy has it
  return all.filter(
    (entry) =>
      !repeated.has(entry) &&
      !(p6spy.length && entry.result.error?.code === 'missingStatement')
  );
}

export const isLog = (text: string) => {
  const lines = text.split(/\r?\n/);
  return lines.some(
    (line, index) =>
      MYBATIS_LINE.test(line) || findRecord(lines, index, 'mysql') !== null
  );
};

/** A statement copied from elsewhere, before the lines of Hibernate */
function findCopied(
  { events, rest }: Records,
  lines: string[]
): HibernateEvent[] {
  if (!events.length || events.some(({ kind }) => kind === 'sql')) return events;
  const sql = lines
    .slice(0, events[0].line - 1)
    .filter((line, i) => rest[i] === line && !LOG_RECORD.test(line))
    .join('\n')
    .trim();
  return sql
    ? [{ kind: 'sql', sql, line: 1, thread: '' }, ...events]
    : events;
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
  let lines = text.split(/\r?\n/);
  let separate = values;
  // Lines of Hibernate's bind log may be in the second field
  const extra = values.split(/\r?\n/);
  if (extra.some((_, i) => findHibernate(extra, i))) {
    lines = [...lines, ...extra];
    separate = '';
  }

  const records = readRecords(lines, dialect);
  const kinds = records.rest.map((line) => MYBATIS_LINE.exec(line)?.[2]);
  const start = kinds.indexOf('Parameters');
  const hasStatement = records.rest.slice(0, start).join('').trim() !== '';
  const isMyBatisLog = kinds.some(
    (kind) => kind && (kind !== 'Parameters' || !hasStatement)
  );

  if (!records.hasRecords && !isMyBatisLog) {
    // A statement copied from elsewhere, followed by the line with the values
    const [sql, own] =
      start > 0
        ? [lines.slice(0, start).join('\n'), lines.slice(start).join('\n')]
        : [text, values];
    return readSeparateValues(own).map((list) =>
      restoreSingle(sql, list, dialect)
    );
  }

  const myBatis = isMyBatisLog
    ? restoreMyBatis(
        records.rest,
        readSeparateValues(separate).join('\n'),
        dialect
      )
    : [];
  const others = [
    ...myBatis,
    ...restoreHibernate(findCopied(records, lines), dialect),
  ];
  return withoutRepeated(records.p6spy, others).map(({ result }) => result);
}
