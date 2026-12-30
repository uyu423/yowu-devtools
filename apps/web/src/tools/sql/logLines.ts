// Lines of a log: where a record starts and which thread wrote it
import type { RestoredStatement } from './statement';

/** A restored statement and what tells whether another log line repeats it */
export interface LogEntry {
  result: RestoredStatement;
  /** Statement as logged, with its "?" */
  source: string;
  /** Prefix of the line without the time */
  thread: string;
}

export const MYBATIS_LINE =
  /^(.*?)(?:=+>\s+|^\s*)(Preparing|Parameters|Executing):(?:\s(.*))?$/;
/** Starts of lines that are certainly not the rest of a value */
export const LOG_RECORD =
  /^\s*(?:\[?\d{4}[-/.]\d\d[-/.]\d\d[T\s]|\[?\d\d:\d\d:\d\d|\[?(?:TRACE|DEBUG|INFO|WARN|ERROR)\b|(?:Creating a new|Closing non|Releasing|Registering|Transaction) .*SqlSession|JDBC Connection \[)/;
/** Header of p6spy's SingleLineFormat, after the time */
export const P6_SINGLE =
  /\|\d+\|([a-z]+)\|connection ?-?\d+\|(?:url [^|]*\|)?/;
/** Header of p6spy's MultiLineFormat */
export const P6_MULTI =
  /#[^|#]*\| took \d+ms \| ([a-z]+) \| connection ?-?\d+\| ?url .*$/;
/** A logger of Hibernate with the separator before its message */
const HIBERNATE_LOGGER =
  /(?:org\.hibernate|o\.h(?:ibernate)?)\.[\w.$]+\s*(?:--?|[:\]])(?:\s|$)/;

/** Whether the line starts a record and so ends a value or a statement */
export const isRecordStart = (line: string) =>
  LOG_RECORD.test(line) ||
  /^Hibernate:/.test(line) ||
  HIBERNATE_LOGGER.test(line) ||
  MYBATIS_LINE.test(line) ||
  P6_SINGLE.test(line) ||
  P6_MULTI.test(line);

const TIME =
  /\d{4}[-/.]\d\d[-/.]\d\d(?:[T\s]+\d\d:\d\d(?::\d\d)?(?:[.,]\d+)?)?(?:Z|[-+]\d\d:?\d\d)?|\d\d:\d\d:\d\d(?:[.,]\d+)?/g;
const LEVEL = /^(?:TRACE|DEBUG|INFO|WARN|ERROR)$/;

/** What the lines of one thread have in common: the prefix without the time */
export const getThread = (prefix: string) =>
  prefix.replace(TIME, '').replace(/\s+/g, ' ').trim();

/**
 * Same for Hibernate and p6spy, whose statements and values come from
 * different loggers and levels
 */
export const getThreadWithoutLogger = (prefix: string) =>
  getThread(
    prefix
      .replace(/(?:org\.hibernate|o\.h(?:ibernate)?)\.[\w.$]*|\bp6spy\b/g, '')
      .replace(/\b(?:TRACE|DEBUG|INFO|WARN|ERROR)\b/, '')
  ).replace(/(?:\s*[-:#])+$/, '');

/** The names in brackets, as in [nio-8080-exec-1], without levels */
export const getThreadNames = (thread: string) =>
  [...thread.matchAll(/\[([^[\]]*)\]/g)]
    .map(([, name]) => name.trim())
    .filter((name) => name !== '' && !LEVEL.test(name));

/** Whether the prefix names a thread */
export const hasThread = (thread: string) => getThreadNames(thread).length > 0;
