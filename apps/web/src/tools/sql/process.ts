// Runs in a worker: the formatter is slow for large input and too large for
// the first load. Import only types from here in the page.
import { formatSql, minifySql, type FormatOptions } from './format';
import {
  isLog,
  restoreStatements,
  type RestoredStatement,
} from './restore';
import { SqlError, type SqlErrorCode } from './tokenizer';

export type SqlMode = 'format' | 'minify' | 'restore';

export interface SqlRequest extends FormatOptions {
  mode: SqlMode;
  source: string;
  /** Values for a statement that is not in a log */
  parameters: string;
  /** Whether to format restored statements */
  isPretty: boolean;
}

export interface SqlProblem {
  code: SqlErrorCode | 'isLog';
  line?: number;
}

export interface SqlResult {
  statements: RestoredStatement[];
  /** Why there is no result at all */
  problem?: SqlProblem;
}

function layOut(
  statement: RestoredStatement,
  options: FormatOptions
): RestoredStatement {
  if (statement.sql === null) return statement;
  try {
    return { ...statement, sql: formatSql(statement.sql, options) };
  } catch (error) {
    if (!(error instanceof SqlError)) throw error;
    const warnings = [...statement.warnings, { code: 'notFormatted' as const }];
    return { ...statement, warnings };
  }
}

export function processSql(request: SqlRequest): SqlResult {
  const { mode, source, parameters, dialect, isPretty } = request;
  if (mode === 'restore') {
    const statements = restoreStatements(source, parameters, dialect);
    return {
      statements: isPretty
        ? statements.map((statement) => layOut(statement, request))
        : statements,
    };
  }
  if (isLog(source)) return { statements: [], problem: { code: 'isLog' } };
  try {
    const sql =
      mode === 'format' ? formatSql(source, request) : minifySql(source, dialect);
    return { statements: [{ sql, line: 1, warnings: [] }] };
  } catch (error) {
    if (!(error instanceof SqlError)) throw error;
    return { statements: [], problem: { code: error.code, line: error.line } };
  }
}
