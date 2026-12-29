import {
  formatDialect,
  mariadb,
  mysql,
  plsql,
  postgresql,
  sqlite,
  transactsql,
} from 'sql-formatter';
import {
  hasMapperTags,
  isMySql,
  lineAt,
  SqlError,
  tokenize,
  type Dialect,
  type Token,
} from './tokenizer';

export type Indent = '2' | '4' | 'tab';
export type KeywordCase = 'preserve' | 'upper' | 'lower';

export interface FormatOptions {
  dialect: Dialect;
  indent: Indent;
  keywordCase: KeywordCase;
}

const FORMATTERS = {
  mysql,
  mariadb,
  postgresql,
  oracle: plsql,
  sqlserver: transactsql,
  sqlite,
};

/**
 * Whether a token is something to bind that not every dialect of the formatter
 * knows. #{id} would even be a comment in MySQL.
 */
function isParameter(tokens: Token[], index: number, dialect: Dialect) {
  const { type, text } = tokens[index];
  if (type === 'placeholder') return true;
  if (type !== 'symbol') return false;
  const textAt = (offset: number) => tokens[index + offset]?.text ?? '';
  if (text === '?') {
    // ??, ?| and ?& are operators for JSON; ?|| is a parameter and ||
    return !(
      textAt(-1) === '?' ||
      textAt(1) === '?' ||
      (dialect === 'postgresql' &&
        (textAt(1) === '&' || (textAt(1) === '|' && textAt(2) !== '|')))
    );
  }
  // :name, but not a::int or list[a:b]
  return (
    text === ':' &&
    /^[\p{L}_]/u.test(textAt(1)) &&
    tokens[index + 1].type === 'word' &&
    !/[\p{L}\p{N}_:)\]]$/u.test(textAt(-1))
  );
}

/** Joins 1..10 of PL/SQL, which the formatter reads as "1." and ".10" */
function joinRanges(tokens: Token[]): Token[] {
  const joined: Token[] = [];
  let i = 0;
  while (i < tokens.length) {
    if (tokens[i].text !== '.' || tokens[i + 1]?.text !== '.') {
      joined.push(tokens[i++]);
      continue;
    }
    const parts = tokens.slice(i, i + 2);
    i += 2;
    if (joined.at(-1)?.type === 'word') parts.unshift(joined.pop()!);
    if (tokens[i]?.type === 'word') parts.push(tokens[i++]);
    const text = parts.map((part) => part.text).join('');
    joined.push({ type: 'placeholder', text, index: parts[0].index });
  }
  return joined;
}

/** Replaces parameters by names, which every dialect can format */
function hideParameters(sql: string, tokens: Token[], dialect: Dialect) {
  let prefix = 'bind_';
  while (sql.toLowerCase().includes(prefix)) prefix += 'x_';
  const hidden: string[] = [];
  const text = tokens
    .map((token, index) => {
      if (!isParameter(tokens, index, dialect)) return token.text;
      hidden.push(token.text);
      return `${prefix}${hidden.length - 1}_`;
    })
    .join('');
  const marker = new RegExp(`${prefix}(\\d+)_`, 'g');
  return {
    text,
    restore: (formatted: string) =>
      formatted.replace(marker, (_, index) => hidden[Number(index)]),
  };
}

const OPERATOR_CHARACTER = /^[-+*/<>=~!@#%^&|?:.]$/;
/** Words that belong to the string after them, as in N'text' */
const STRING_PREFIX = /^(?:n|x|b|_\w+)$/i;

const isGlued = (left: Token, right: Token) =>
  left.index + left.text.length === right.index;

/** Whether two tokens mean something else with a space between them */
function isUnit(left: Token, right: Token, dialect: Dialect): boolean {
  if (left.type === 'symbol' && right.type === 'symbol') {
    const pair = [left.text, right.text];
    if (!pair.every((text) => OPERATOR_CHARACTER.test(text))) return false;
    // "a . *" is the same as "a.*"
    if (pair.includes('.')) return left.text === right.text;
    // "a=-1" and "a=@b" are two operators; "<@" is one in PostgreSQL
    const startsOperand =
      '+-~!'.includes(right.text) ||
      (right.text === '@' && (left.text === '=' || dialect !== 'postgresql'));
    return !(startsOperand && '=<>+-*/%|&^'.includes(left.text));
  }
  if (left.type === 'symbol' && '@:$#'.includes(left.text)) return true;
  if (right.type === 'symbol' && right.text === '@') {
    return left.type === 'string' || left.type === 'name';
  }
  return (
    left.type === 'word' &&
    right.type === 'string' &&
    STRING_PREFIX.test(left.text)
  );
}

const gapBetween = (sql: string, left: Token, right: Token) =>
  sql.slice(left.index + left.text.length, right.index);

/** PostgreSQL joins two strings only if they are on different lines */
const needsLineBreak = (
  sql: string,
  left: Token,
  right: Token,
  dialect: Dialect
) =>
  dialect === 'postgresql' &&
  left.type === 'string' &&
  right.type === 'string' &&
  /[\r\n]/.test(gapBetween(sql, left, right));

/** GO and /, which end a batch in client programs, on a line of their own */
function isBatchEnd(
  sql: string,
  [previous, token, next]: (Token | undefined)[],
  dialect: Dialect
): boolean {
  if (!token) return false;
  const isMark =
    dialect === 'sqlserver'
      ? /^go$/i.test(token.text)
      : dialect === 'oracle' && token.text === '/' && previous?.text === ';';
  return (
    isMark &&
    (!previous || gapBetween(sql, previous, token).includes('\n')) &&
    (!next || gapBetween(sql, token, next).includes('\n'))
  );
}

const withoutSpaces = (tokens: Token[]) =>
  tokens.filter(({ type }) => type !== 'space');

/**
 * Compares SQL before and after formatting: only spaces, line breaks and the
 * case of keywords may differ.
 * @returns position of the first other difference in `before`, or -1
 */
export function findDamage(
  before: string,
  after: string,
  { dialect, keywordCase }: Pick<FormatOptions, 'dialect' | 'keywordCase'>
): number {
  const old = withoutSpaces(tokenize(before, dialect));
  const now = withoutSpaces(tokenize(after, dialect));
  const normalize = ({ type, text }: Token) => {
    if (type === 'comment') return text.replace(/\s+/g, ' ').trim();
    return type === 'word' && keywordCase !== 'preserve'
      ? text.toLowerCase()
      : text;
  };
  for (let i = 0; i < old.length; i++) {
    const token = old[i];
    if (!now[i] || now[i].type !== token.type) return token.index;
    if (normalize(token) !== normalize(now[i])) return token.index;

    const around = (tokens: Token[]) => [tokens[i - 1], tokens[i], tokens[i + 1]];
    if (
      isBatchEnd(before, around(old), dialect) &&
      !isBatchEnd(after, around(now), dialect)
    ) {
      return token.index;
    }
    if (i === 0) continue;
    if (
      isGlued(old[i - 1], token) !== isGlued(now[i - 1], now[i]) &&
      isUnit(old[i - 1], token, dialect)
    ) {
      return token.index;
    }
    if (
      needsLineBreak(before, old[i - 1], token, dialect) &&
      !needsLineBreak(after, now[i - 1], now[i], dialect)
    ) {
      return token.index;
    }
  }
  return now.length > old.length ? before.length : -1;
}

/** Tokens of SQL that this tool can lay out in a new way */
function readSql(sql: string, dialect: Dialect): Token[] {
  if (hasMapperTags(sql)) throw new SqlError('xmlTags');
  const tokens = tokenize(sql, dialect);
  // Commands of client programs, where line breaks have a meaning
  const command = tokens.find(
    ({ type, text, index }) =>
      (type === 'symbol' && text === '\\') ||
      (isMySql(dialect) &&
        /^delimiter$/i.test(text) &&
        /(?:^|\n)\s*$/.test(sql.slice(Math.max(0, index - 100), index)))
  );
  if (command) throw new SqlError('notPreserved', lineAt(sql, command.index));
  return tokens;
}

/** @throws SqlError instead of returning SQL with another meaning */
export function formatSql(sql: string, options: FormatOptions): string {
  const { dialect, indent, keywordCase } = options;
  const tokens = readSql(sql, dialect);
  const { text, restore } = hideParameters(
    sql,
    dialect === 'oracle' ? joinRanges(tokens) : tokens,
    dialect
  );
  let formatted: string;
  try {
    formatted = formatDialect(text, {
      dialect: FORMATTERS[dialect],
      tabWidth: indent === '4' ? 4 : 2,
      useTabs: indent === 'tab',
      keywordCase,
    });
  } catch (error) {
    const line = /at line (\d+)/.exec((error as Error).message)?.[1];
    throw new SqlError('syntax', line ? Number(line) : undefined);
  }
  const damage = findDamage(text, formatted, options);
  if (damage >= 0) throw new SqlError('notPreserved', lineAt(text, damage));
  return restore(formatted);
}

/** Comments that change how a statement runs: hints and version comments */
const isHint = (text: string, dialect: Dialect) =>
  /^\/\*(?:\+|M?!)/.test(text) || (dialect === 'oracle' && text.startsWith('--+'));

/** Removes comments and the spaces that no dialect needs */
export function minifySql(sql: string, dialect: Dialect): string {
  const tokens = readSql(sql, dialect).filter(
    ({ type, text }) =>
      type !== 'space' && !(type === 'comment' && !isHint(text, dialect))
  );
  let result = '';
  tokens.forEach((token, index) => {
    const previous = tokens[index - 1];
    if (previous) {
      const isLineEnd =
        previous.text.startsWith('--') ||
        needsLineBreak(sql, previous, token, dialect) ||
        isBatchEnd(sql, [tokens[index - 2], previous, token], dialect) ||
        isBatchEnd(sql, [previous, token, tokens[index + 1]], dialect);
      // "count (" and "count(" differ in MySQL, so "(" keeps its space
      const isTight =
        isGlued(previous, token) ||
        (previous.type === 'symbol' && '(,;'.includes(previous.text)) ||
        (token.type === 'symbol' && '),;'.includes(token.text));
      if (isLineEnd) result += '\n';
      else if (!isTight) result += ' ';
    }
    result += token.text;
  });
  return result;
}
