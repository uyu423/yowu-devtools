// What all kinds of log share: the result, and how values get into a statement
import { isMySql, SqlError, tokenize, type Dialect } from './tokenizer';

export type RestoreIssueCode =
  // Errors: the statement is not restored
  | 'countMismatch'
  | 'commentHidesRest'
  | 'missingParameters'
  | 'missingBindings'
  | 'missingStatement'
  | 'unreadableValues'
  | 'unclosed'
  // Warnings: the statement is restored, but may be wrong
  | 'ambiguousValues'
  | 'unclearPair'
  | 'notInLog'
  | 'enumName'
  | 'noFraction'
  | 'unbound'
  | 'notFormatted';

export interface RestoreIssue {
  code: RestoreIssueCode;
  /** Number of "?" in the statement */
  expected?: number;
  /** Number of values in the log */
  found?: number;
  /** Java or JDBC type */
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

export const INTEGER_TYPES = new Set([
  'Byte',
  'Short',
  'Integer',
  'Long',
  'BigInteger',
  'AtomicInteger',
  'AtomicLong',
]);
export const DECIMAL_TYPES = new Set(['Float', 'Double', 'BigDecimal']);
export const INTEGER = /^[-+]?\d+$/;
export const DECIMAL = /^[-+]?\d+(?:\.\d+)?(?:E[-+]?\d+)?$/i;
export const NOT_A_NUMBER = /^(?:NaN|-?Infinity)$/;

export function quote(text: string, dialect: Dialect): string {
  const escaped = isMySql(dialect) ? text.replaceAll('\\', '\\\\') : text;
  // Without N, SQL Server replaces letters that its code page does not have
  const prefix =
    dialect === 'sqlserver' && /[^\0-\x7f]/.test(text) ? 'N' : '';
  return `${prefix}'${escaped.replaceAll("'", "''")}'`;
}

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

export interface StatementParts {
  /** The statement between its "?" */
  parts: string[];
  hasLineComment: boolean;
}

/** @throws SqlError for a quote or comment without an end */
export function splitAtParameters(
  sql: string,
  dialect: Dialect
): StatementParts {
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

/** null for a statement that cannot be read */
export function tryToSplit(
  sql: string,
  dialect: Dialect
): StatementParts | null {
  try {
    return splitAtParameters(sql, dialect);
  } catch (error) {
    if (!(error instanceof SqlError)) throw error;
    return null;
  }
}

/** The statement with one literal between each two parts */
export function joinLiterals(parts: string[], literals: string[]): string {
  return literals
    .reduce((text, literal, index) => {
      // "a-?" with -1 must not become the comment "a--1"
      const gap = text.endsWith('-') && literal.startsWith('-') ? ' ' : '';
      return text + gap + literal + parts[index + 1];
    }, parts[0])
    .trim();
}
