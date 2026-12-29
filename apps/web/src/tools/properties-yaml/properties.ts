// Reads and writes .properties files by the rules of java.util.Properties, plus
// the separators between documents (#--- and !---) of Spring Boot.
import {
  ConvertError,
  type Entry,
  type PropertiesDocument,
  type Warning,
} from './types';

const SEPARATOR = /^[#!]---[ \t\f]*$/;
const COMMENT = /^[ \t\f]*([#!])(.*)$/s;
/** The line continues if it ends with an odd number of backslashes */
const CONTINUES = /(?:^|[^\\])(?:\\\\)*\\$/;
const ESCAPES: Record<string, string> = { t: '\t', n: '\n', r: '\r', f: '\f' };

// Spring Boot reads .properties files as ISO-8859-1. Files are saved as UTF-8
// today, and only ASCII looks the same in both.
const NOT_ASCII = /[\u0080-\uffff]/g;
const isAscii = (text: string) => text.search(NOT_ASCII) < 0;

function unescape(text: string, line: number): string {
  return text.replace(
    /\\(?:u([\da-fA-F]{4})|(u[\s\S]{0,4})|([\s\S]))/g,
    (all, code?: string, wrong?: string, character?: string) => {
      if (code) return String.fromCharCode(parseInt(code, 16));
      if (wrong) throw new ConvertError('badUnicode', line, all);
      return ESCAPES[character!] ?? character!;
    }
  );
}

/** Position of the first match that has no backslash before it, or the end */
function findUnescaped(text: string, pattern: RegExp): number {
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\') i++;
    else if (pattern.test(text[i])) return i;
  }
  return text.length;
}

/** Makes \uXXXX of letters readable; a comment has no other escapes */
const readComment = (text: string) =>
  text
    .replace(/(?:\\u[\da-fA-F]{4})+/g, (codes) => {
      const decoded = codes.replace(/\\u(.{4})/g, (_, code) =>
        String.fromCharCode(parseInt(code, 16))
      );
      return /^[\u00a0-\uffff]+$/.test(decoded) ? decoded : codes;
    })
    .trimEnd();

export function parseProperties(source: string): {
  documents: PropertiesDocument[];
  warnings: Warning[];
} {
  const lines = source.replace(/^\ufeff/, '').split(/\r\n|\r|\n/);
  const documents: PropertiesDocument[] = [];
  const warnings: Warning[] = [];
  let entries = new Map<string, Entry>();
  let comments: string[] = [];
  let hasOtherLetters = false;
  const endDocument = () => {
    if (entries.size || comments.length) {
      documents.push({ entries: [...entries.values()], footer: comments });
    }
    entries = new Map();
    comments = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = i + 1;
    const comment = COMMENT.exec(lines[i]);
    if (comment) {
      const [, prefix, text] = comment;
      const isSeparator = SEPARATOR.test(lines[i]);
      const hasNeighbour = [lines[i - 1], lines[i + 1]].some(
        (next) => next !== undefined && COMMENT.exec(next)?.[1] === prefix
      );
      if (isSeparator && !hasNeighbour) {
        endDocument();
        continue;
      }
      if (isSeparator) warnings.push({ code: 'separatorIgnored', line });
      comments.push(readComment(text));
      continue;
    }

    let text = lines[i].replace(/^[ \t\f]+/, '');
    while (CONTINUES.test(text)) {
      text = text.slice(0, -1);
      if (i + 1 >= lines.length) break;
      text += lines[++i].replace(/^[ \t\f]+/, '');
    }
    if (!text) continue;
    if (!hasOtherLetters && !isAscii(text)) {
      hasOtherLetters = true;
      warnings.push({ code: 'inputNotAscii', line });
    }
    const keyEnd = findUnescaped(text, /[=: \t\f]/);
    const key = unescape(text.slice(0, keyEnd), line);
    const rest = text.slice(keyEnd).replace(/^[ \t\f]*[=:]?[ \t\f]*/, '');
    const value = unescape(rest, line);
    if (entries.has(key)) {
      warnings.push({ code: 'repeatedName', line, key });
      // The last one counts. Comments of all of them are kept.
      comments.unshift(...entries.get(key)!.comments);
      entries.delete(key);
    }
    entries.set(key, { key, value, line, comments });
    comments = [];
  }
  endDocument();
  return { documents, warnings };
}

const toCode = (character: string) =>
  `\\u${character.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`;

const ESCAPED: Record<string, string> = {
  '\\': '\\\\',
  '\t': '\\t',
  '\n': '\\n',
  '\r': '\\r',
  '\f': '\\f',
};
/** Characters that cannot be seen or that some programs read as a line break */
const INVISIBLE = /[\p{Cc}\p{Zl}\p{Zp}\p{Surrogate}\ufeff]/gu;

function escape(text: string, asciiOnly: boolean): string {
  const escaped = text
    .replace(/[\\\t\n\r\f]/g, (character) => ESCAPED[character])
    .replace(INVISIBLE, toCode);
  return asciiOnly ? escaped.replace(NOT_ASCII, toCode) : escaped;
}

const writeEntry = ({ key, value }: Entry, asciiOnly: boolean) => {
  const name = escape(key, asciiOnly).replace(/[ =:#!]/g, '\\$&');
  // Editors remove spaces at the end of a line
  const text = escape(value, asciiOnly)
    .replace(/ $/, '\\u0020')
    .replace(/^ /, '\\ ');
  return `${name}=${text}`;
};

/** @param asciiOnly - for keys and values. No program reads the comments, so
 * they stay readable; bytes of UTF-8 cannot end a comment in ISO-8859-1. */
export function writeProperties(
  documents: PropertiesDocument[],
  asciiOnly: boolean
): { output: string; warnings: Warning[] } {
  const warnings: Warning[] = [];
  const lines: string[] = [];
  let hasOtherLetters = false;
  const writeComments = (comments: string[], prefix = '#') => {
    for (const comment of comments) {
      const text = comment.replace(INVISIBLE, ' ').trimEnd();
      // "#---" would start a new document
      const gap = text.startsWith('---') ? ' ' : '';
      lines.push(prefix + gap + text);
    }
  };

  const filled = documents.filter(({ entries }) => entries.length);
  // A document without properties has no meaning, but its comments stay
  const footerOf = new Map<PropertiesDocument, string[]>();
  let last = filled[0];
  const orphans: string[] = [];
  for (const document of documents) {
    if (document.entries.length) last = document;
    const target = last ? (footerOf.get(last) ?? []) : orphans;
    target.push(...document.footer);
    if (last) footerOf.set(last, target);
  }
  writeComments(orphans);

  filled.forEach((document, index) => {
    if (index > 0) lines.push('#---');
    document.entries.forEach((entry, position) => {
      // Spring Boot ignores a separator next to a comment
      const isMoved = index > 0 && position === 0 && entry.comments.length > 0;
      if (!isMoved) writeComments(entry.comments);
      const written = writeEntry(entry, asciiOnly);
      if (!hasOtherLetters && !isAscii(written)) {
        hasOtherLetters = true;
        warnings.push({ code: 'outputNotAscii', line: entry.line });
      }
      lines.push(written);
      if (isMoved) {
        writeComments(entry.comments, document.entries.length > 1 ? '#' : '!');
        warnings.push({ code: 'commentMoved', line: entry.line, key: entry.key });
      }
    });
    const isLast = index === filled.length - 1;
    writeComments(footerOf.get(document)!, isLast ? '#' : '!');
  });
  return { output: lines.length ? `${lines.join('\n')}\n` : '', warnings };
}
