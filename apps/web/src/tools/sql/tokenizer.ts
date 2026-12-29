export const DIALECTS = [
  'mysql',
  'mariadb',
  'postgresql',
  'oracle',
  'sqlserver',
  'sqlite',
] as const;
export type Dialect = (typeof DIALECTS)[number];

export type TokenType =
  | 'space'
  | 'comment'
  | 'string'
  /** Quoted name: `a`, "a" or [a] */
  | 'name'
  | 'word'
  /** #{id} or ${name} of MyBatis */
  | 'placeholder'
  /** One character */
  | 'symbol';

export interface Token {
  type: TokenType;
  text: string;
  /** Position in the SQL */
  index: number;
}

export type SqlErrorCode =
  | 'unclosed'
  | 'xmlTags'
  | 'syntax'
  | 'notPreserved';

/** Something the tool cannot handle; the page explains the code */
export class SqlError extends Error {
  readonly code: SqlErrorCode;
  readonly line?: number;
  constructor(code: SqlErrorCode, line?: number) {
    super(code);
    this.code = code;
    this.line = line;
  }
}

export const lineAt = (sql: string, index: number) =>
  sql.slice(0, index).split('\n').length;

export const isMySql = (dialect: Dialect) =>
  dialect === 'mysql' || dialect === 'mariadb';

// A doubled quote ends one part and starts the next
const BACKSLASH_STRING = /(?:'[^'\\]*(?:\\[\s\S][^'\\]*)*')+/y;
const BACKSLASH_QUOTED = /(?:"[^"\\]*(?:\\[\s\S][^"\\]*)*")+/y;
const PLAIN_STRING = /(?:'[^']*')+/y;
const PLAIN_QUOTED = /(?:"[^"]*")+/y;
const BACKTICKS = /(?:`[^`]*`)+/y;
const BRACKETS = /\[[^\]]*\](?:\][^\]]*\])*/y;
const DOLLAR_STRING = /(\$(?:[\p{L}_][\p{L}\p{N}_]*)?\$)[\s\S]*?\1/uy;
const ORACLE_STRING =
  /n?q'(?:\[[\s\S]*?\]'|\{[\s\S]*?\}'|\([\s\S]*?\)'|<[\s\S]*?>'|([^\s[{(<])[\s\S]*?\1')/iy;

/** What a quote, or a word right before a quote, starts */
function stringRules(dialect: Dialect): [TokenType, RegExp][] {
  if (isMySql(dialect)) {
    return [
      ['string', BACKSLASH_STRING],
      ['string', BACKSLASH_QUOTED],
      ['name', BACKTICKS],
    ];
  }
  const rules: [TokenType, RegExp][] = [
    ['string', PLAIN_STRING],
    ['name', PLAIN_QUOTED],
  ];
  if (dialect === 'postgresql') {
    rules.unshift(
      ['string', /e(?:'[^'\\]*(?:\\[\s\S][^'\\]*)*')+/iy],
      ['string', DOLLAR_STRING]
    );
  }
  if (dialect === 'oracle') rules.unshift(['string', ORACLE_STRING]);
  if (dialect === 'sqlite') rules.push(['name', BACKTICKS]);
  if (dialect === 'sqlite' || dialect === 'sqlserver') {
    rules.push(['name', BRACKETS]);
  }
  return rules;
}

const SPACE = /[\s\ufeff]+/y;
const PLACEHOLDER = /[#$]\{[^{}]*\}/y;
// In log_${month}, the $ starts a placeholder
const WORD = /[\p{L}\p{M}\p{N}_](?:[\p{L}\p{M}\p{N}_]|\$(?!\{))*/uy;
// Temporary tables (#tmp) and names such as A#B
const WORD_WITH_HASH =
  /[\p{L}\p{M}\p{N}_#](?:[\p{L}\p{M}\p{N}_]|[$#](?!\{))*/uy;
const LINE_COMMENT = /--[^\r\n]*/y;
// MySQL reads "5--1" as a subtraction
const MYSQL_LINE_COMMENT = /--(?=\s|$)[^\r\n]*|#[^\r\n]*/y;
const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//y;

function matchAt(pattern: RegExp, sql: string, index: number) {
  pattern.lastIndex = index;
  return pattern.exec(sql)?.[0];
}

/** End of a comment that may contain other comments, or -1 */
function endOfNestedComment(sql: string, start: number): number {
  const mark = /\/\*|\*\//g;
  mark.lastIndex = start;
  let depth = 0;
  for (let match = mark.exec(sql); match; match = mark.exec(sql)) {
    depth += match[0] === '/*' ? 1 : -1;
    if (depth === 0) return mark.lastIndex;
  }
  return -1;
}

/**
 * Takes SQL apart. All texts together are the input again.
 * @throws SqlError for a quote or comment without an end
 */
export function tokenize(sql: string, dialect: Dialect): Token[] {
  const nested = dialect === 'postgresql' || dialect === 'sqlserver';
  const rules: [TokenType, RegExp][] = [
    ['space', SPACE],
    ['placeholder', PLACEHOLDER],
    ['comment', isMySql(dialect) ? MYSQL_LINE_COMMENT : LINE_COMMENT],
    ['comment', BLOCK_COMMENT],
    ...stringRules(dialect),
    [
      'word',
      dialect === 'oracle' || dialect === 'sqlserver' ? WORD_WITH_HASH : WORD,
    ],
  ];
  const quotes = new Set(
    isMySql(dialect) || dialect === 'sqlite' ? `'"\`` : `'"`
  );

  const tokens: Token[] = [];
  let index = 0;
  while (index < sql.length) {
    let type: TokenType = 'symbol';
    let text: string | undefined;
    if (nested && sql.startsWith('/*', index)) {
      const end = endOfNestedComment(sql, index);
      if (end > 0) {
        type = 'comment';
        text = sql.slice(index, end);
      }
    } else {
      for (const [ruleType, pattern] of rules) {
        text = matchAt(pattern, sql, index);
        if (text) {
          type = ruleType;
          break;
        }
      }
    }
    if (!text) {
      if (sql.startsWith('/*', index) || quotes.has(sql[index])) {
        throw new SqlError('unclosed', lineAt(sql, index));
      }
      text = String.fromCodePoint(sql.codePointAt(index)!);
    }
    tokens.push({ type, text, index });
    index += text.length;
  }
  return tokens;
}

const MAPPER_TAG =
  /<\/?(?:if|where|set|choose|when|otherwise|trim|foreach|include|bind|sql|selectKey|mapper|select|insert|update|delete|script)(?:\s[^<>]*)?\/?>|<!\[CDATA\[|&(?:lt|gt|amp|quot|apos);/;
const QUOTED = /'[^']*'|"[^"]*"/g;

/** Whether the text has tags of a MyBatis mapper outside of quotes */
export const hasMapperTags = (sql: string) =>
  // Attributes keep their quotes, but not what is between them
  MAPPER_TAG.test(
    sql.replace(QUOTED, (text) => text[0] + ' '.repeat(text.length - 2) + text[0])
  );
