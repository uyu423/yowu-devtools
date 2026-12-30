import type { Issue } from '@/components/common/IssueList';
import type { SqlProblem } from './process';
import type { RestoredStatement, RestoreIssue } from './restore';

type Translate = (key: string) => string;

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, name) => String(values[name] ?? all));

export function describeProblem({ code, line }: SqlProblem, t: Translate) {
  const text = {
    unclosed: () => t('tool.sql.problem.unclosed'),
    xmlTags: () => t('tool.sql.problem.xmlTags'),
    syntax: () => t('tool.sql.problem.syntax'),
    notPreserved: () => t('tool.sql.problem.notPreserved'),
    isLog: () => t('tool.sql.problem.isLog'),
  }[code]();
  return line ? `${fill(t('tool.sql.line'), { line })}: ${text}` : text;
}

export function describeIssue(issue: RestoreIssue, t: Translate) {
  const { code, expected = 0, found = 0, type = '' } = issue;
  const text = {
    countMismatch: () => t('tool.sql.issue.countMismatch'),
    commentHidesRest: () => t('tool.sql.issue.commentHidesRest'),
    missingParameters: () => t('tool.sql.issue.missingParameters'),
    missingBindings: () => t('tool.sql.issue.missingBindings'),
    missingStatement: () => t('tool.sql.issue.missingStatement'),
    enumName: () => t('tool.sql.issue.enumName'),
    noFraction: () => t('tool.sql.issue.noFraction'),
    unbound: () => t('tool.sql.issue.unbound'),
    unreadableValues: () => t('tool.sql.issue.unreadableValues'),
    unclosed: () => t('tool.sql.problem.unclosed'),
    ambiguousValues: () => t('tool.sql.issue.ambiguousValues'),
    unclearPair: () => t('tool.sql.issue.unclearPair'),
    notInLog: () => t('tool.sql.issue.notInLog'),
    notFormatted: () => t('tool.sql.issue.notFormatted'),
  }[code]();
  return fill(text, { expected, found, type });
}

/** Errors and warnings with the number and line of their statement */
export const listIssues = (
  statements: RestoredStatement[],
  t: Translate
): Issue[] =>
  statements.flatMap(({ error, warnings, line }, index) =>
    [...(error ? [error] : []), ...warnings].map((issue, position) => ({
      id: `${index}-${position}`,
      isError: issue === error,
      text: `${fill(t('tool.sql.statement'), {
        number: index + 1,
        line,
      })}: ${describeIssue(issue, t)}`,
    }))
  );

/** Statements as one text, in which comments mark those to check */
export function joinStatements(
  statements: RestoredStatement[],
  t: Translate
): string {
  const texts = statements.map(({ sql, error, warnings }) => {
    const marks = [...(error ? [error] : []), ...warnings]
      .filter(({ code }) => code !== 'notFormatted')
      .map((issue) => `-- ${describeIssue(issue, t)}`);
    if (sql === null) return marks.join('\n');
    const end = statements.length > 1 && !/;\s*$/.test(sql) ? endOf(sql) : '';
    return [...marks, sql + end].join('\n');
  });
  return texts.join('\n\n');
}

/** A comment in the last line would hide the semicolon */
const endOf = (sql: string) =>
  /--|#/.test(sql.slice(sql.lastIndexOf('\n') + 1)) ? '\n;' : ';';
