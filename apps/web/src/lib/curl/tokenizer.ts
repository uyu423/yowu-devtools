/**
 * cURL Parser - Tokenizer
 *
 * Splits a command into words the way a POSIX shell does: quoted and unquoted
 * parts that touch form one word, and empty quotes form an empty word.
 * Commands written for the Windows command prompt are recognised too.
 *
 * Deliberately more lenient than a shell: `&`, `|` and `;` inside a word are
 * kept, because URLs are often pasted without quotes, and an unquoted line
 * continuation or newline separates words.
 */

export interface Token {
  value: string;
  quoted: boolean; // true if any part of the token was quoted
  quoteType?: "'" | '"'; // type of the first quote used
  expands?: true; // the shell would replace a variable or command in it
}

const ANSI_C_ESCAPES: Record<string, string> = {
  a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', n: '\n', r: '\r',
  t: '\t', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?',
};

/** Characters that mean nothing special anywhere */
const PLAIN_TEXT = /[^\s"'\\$`#]+/y;

/** Decodes the content of $'...' */
function decodeAnsiC(text: string): string {
  return text.replace(
    /((?:\\x[\da-fA-F]{1,2}|\\[0-7]{1,3})+)|\\u([\da-fA-F]{1,4})|\\U([\da-fA-F]{1,8})|\\c([\s\S])|\\([\s\S])/g,
    (match, bytes, unit, codePoint, control, char) => {
      if (bytes) {
        // Consecutive bytes can form one UTF-8 character
        const codes = (bytes as string).match(/x[\da-fA-F]+|[0-7]+/g)!;
        return new TextDecoder().decode(
          Uint8Array.from(codes, (code) =>
            code[0] === 'x' ? parseInt(code.slice(1), 16) : parseInt(code, 8)
          )
        );
      }
      // Browsers write \u per UTF-16 unit, so pairs of them must stay joinable
      if (unit) return String.fromCharCode(parseInt(unit, 16));
      if (codePoint) {
        const value = parseInt(codePoint, 16);
        return value <= 0x10ffff ? String.fromCodePoint(value) : match;
      }
      if (control) return String.fromCharCode(control.charCodeAt(0) & 0x1f);
      return ANSI_C_ESCAPES[char] ?? match;
    }
  );
}

/** Reads a variable or command substitution at the given position, if any */
function readExpansion(text: string, start: number): string | null {
  if (text[start] === '`') {
    const end = text.indexOf('`', start + 1);
    return end < 0 ? '`' : text.slice(start, end + 1);
  }
  if (text[start] !== '$' || !/[\w{(?@]/.test(text[start + 1] ?? '')) {
    return null;
  }
  if (text[start + 1] !== '(') return '$';
  let depth = 0;
  for (let i = start + 1; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return text.slice(start, i + 1);
  }
  return '$';
}

/** True for commands that use ^, the escape character of cmd.exe */
function isWindowsPrompt(input: string): boolean {
  const unquoted = input.replace(
    /\$'(?:\\[\s\S]|[^'\\])*'|'[^']*'|"(?:\\[\s\S]|[^"\\])*"/g,
    '""'
  );
  return /\s\^|\^[&\r\n]/.test(unquoted);
}

/** Resolves ^ outside quotes: an escape character, or a line continuation */
function resolveCarets(input: string): string {
  let result = '';
  let inQuotes = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (char === '^' && !inQuotes) {
      const continuation = /^\^[ \t]*\r?\n(\r?\n)?/.exec(input.slice(i));
      if (continuation) {
        // A second newline is text; Chrome writes line breaks in data this way
        if (continuation[1]) result += '\n';
        i += continuation[0].length - 1;
      } else {
        result += input[++i] ?? '';
      }
      continue;
    }
    if (char === '"') inQuotes = !inQuotes;
    result += char;
  }
  return result;
}

/**
 * Tokenize a cURL command string.
 *
 * @param input - The input string to tokenize
 * @returns Array of tokens
 */
export function tokenize(input: string): Token[] {
  const windows = isWindowsPrompt(input);
  const text = windows ? resolveCarets(input) : input;
  const tokens: Token[] = [];
  let word: Token | null = null;
  let i = 0;

  const append = (value: string, quoteType?: Token['quoteType']) => {
    if (!word) {
      word = { value: '', quoted: false };
      tokens.push(word);
    }
    word.value += value;
    if (quoteType) {
      word.quoted = true;
      word.quoteType ??= quoteType;
    }
  };
  /** Copies plain text, or a whole substitution, which may contain quotes */
  const appendUnescaped = () => {
    const expansion = windows ? null : readExpansion(text, i);
    PLAIN_TEXT.lastIndex = i;
    const part = expansion ?? PLAIN_TEXT.exec(text)?.[0] ?? text[i];
    append(part);
    if (expansion) word!.expands = true;
    i += part.length;
  };

  const readDoubleQuotes = () => {
    append('', '"');
    while (i < text.length) {
      const next = text[i + 1];
      if (text[i] === '"') {
        i++;
        // Windows programs read "" inside quotes as one quote
        if (!windows || next !== '"') return;
        append('"');
        i++;
      } else if (text[i] === '\\' && next !== undefined) {
        const lineBreak = windows ? null : /^\\\r?\n/.exec(text.slice(i, i + 3));
        if (lineBreak) {
          i += lineBreak[0].length;
          continue;
        }
        // Other backslashes are kept, e.g. \n in JSON
        const escapable = windows ? '"\\' : '"\\$`';
        append(escapable.includes(next) ? next : `\\${next}`);
        i += 2;
      } else {
        appendUnescaped();
      }
    }
  };

  while (i < text.length) {
    const char = text[i];
    const next = text[i + 1];

    if (/\s/.test(char)) {
      word = null;
      i++;
    } else if (char === '"') {
      i++;
      readDoubleQuotes();
    } else if (windows) {
      const escaped = char === '\\' && (next === '"' || next === '\\');
      append(escaped ? next : char);
      i += escaped ? 2 : 1;
    } else if (char === "'") {
      const end = text.indexOf("'", i + 1);
      append(text.slice(i + 1, end < 0 ? undefined : end), "'");
      i = end < 0 ? text.length : end + 1;
    } else if (char === '$' && next === "'") {
      const content = /^(?:\\[\s\S]|[^'\\])*/.exec(text.slice(i + 2))![0];
      append(decodeAnsiC(content), "'");
      i += content.length + 3;
    } else if (char === '$' && next === '"') {
      i++; // Translated string: same as plain double quotes
    } else if (char === '\\' && next !== undefined) {
      const continuation = /^\\\s*\n/.exec(text.slice(i));
      if (continuation) {
        word = null;
        i += continuation[0].length;
      } else if (/[\w.]/.test(next) && endsInWindowsPath(word)) {
        append(char); // C:\path, pasted without quotes
        i++;
      } else {
        append(next);
        i += 2;
      }
    } else if (char === '#' && !word) {
      const end = text.indexOf('\n', i); // Comment
      i = end < 0 ? text.length : end;
    } else {
      appendUnescaped();
    }
  }

  return tokens;
}

function endsInWindowsPath(word: Token | null): boolean {
  return /(?:^|[=@])[A-Za-z]:(?:$|\\)/.test(word?.value ?? '');
}

/**
 * Normalize line continuations (backslash + newline).
 * Replaces `\` followed by newline with a space.
 * 
 * @param input - The input string
 * @returns Normalized string with line continuations removed
 */
export function normalizeLineContinuations(input: string): string {
  // Replace backslash followed by newline (with optional whitespace) with a space
  return input.replace(/\\\s*\r?\n\s*/g, ' ');
}

/**
 * Extract cURL command from mixed text.
 * Finds the first line that starts with "curl" and extracts the command from
 * there on, without the shell prompt that may precede it.
 * 
 * @param input - The input string (may contain other text)
 * @returns The extracted cURL command, or null if not found
 */
export function extractCurlCommand(input: string): string | null {
  const trimmed = input.trimStart();
  const match = /^([ \t]*)(?:\$[ \t]+)?(?=curl(?:\.exe)?(?:[\s\\^]|$))/m.exec(
    trimmed
  );
  return match && match[1] + trimmed.slice(match.index + match[0].length);
}
