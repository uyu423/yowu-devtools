/**
 * Decides what looks like a secret in a request, and takes it out of share links.
 * Names decide, because values such as tokens have no common form.
 */

export type SecretKind =
  | 'header'
  | 'parameter'
  | 'cookie'
  | 'credentials'
  | 'body'
  | 'option';

/** Never contains the value: the share dialog shows this */
export interface Secret {
  name: string;
  kind: SecretKind;
}

export interface WithoutSecrets<T> {
  state: T;
  secrets: Secret[];
}

/** Matched against lower case words separated by spaces, so "Author" is not "auth" */
const SECRET_NAME = new RegExp(
  [
    String.raw`\b(?:o?auth\d*|authorization|authentication|credentials?|jwt|pass|pwd|passphrase|passcode)\b`,
    // Also as the end of one word: accesstoken, PHPSESSID
    String.raw`(?:token|secrets?|password|passwd|session|sess(?:ion)?id|api ?key)\d*\b`,
    String.raw`\b(?:access|private|encryption|subscription) ?key\b`,
    String.raw`\bcookie\d*$`,
    String.raw`^(?:connect )?sid$`,
  ].join('|')
);
/** Whoever has a signed URL can use it. In a header, a signature belongs to one request. */
const SIGNED_URL = /\b(?:sig|signature)\b/;
/** Says something about a secret: token_type, session-timeout */
const ABOUT_A_SECRET =
  /\b(?:type|url|uri|endpoint|count|limit|expires|expiry|ttl|timeout|length|algorithm|(?:expires|issued) (?:at|in|on))$/;

export function isSecretName(name: string, kind?: SecretKind): boolean {
  const words = name
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z\d]+/g, ' ')
    .trim();
  return (
    (SECRET_NAME.test(words) ||
      (kind === 'parameter' && SIGNED_URL.test(words))) &&
    !ABOUT_A_SECRET.test(words)
  );
}

/** Nothing, only the scheme, or a text such as {{token}} that stands for the value */
const PLACEHOLDER =
  /^\s*(?:(?:bearer|basic)\b)?\s*(?:\{\{[^{}]*\}\}|<your [^<>]*>)?\s*$/i;
const SHELL_VARIABLE = /^(?:(?:bearer|basic|token)\s+)?(?:\$\w+|\$\{\w+\})$/i;

const HAS_SCHEME = /^\s*[a-z][a-z\d+.-]*:\/\//i;
const IS_JSON = /^\s*[{[]/;

const JSON_STRING = String.raw`"[^"\\]*(?:\\[\s\S][^"\\]*)*"`;
/** A string, and the simple value behind it if it is a key */
const JSON_ENTRY = new RegExp(
  String.raw`(${JSON_STRING})(?:(\s*:\s*)(${JSON_STRING}|-?\d[\w.+-]*))?`,
  'g'
);

function readJsonString(text: string): string {
  try {
    return JSON.parse(text) as string;
  } catch {
    return text.slice(1, -1); // A draft with a wrong escape or a line break
  }
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
}

/**
 * Copies parts of a request without their secrets and remembers the names. Everything
 * else stays exactly as it was, also the format of a body and the digits of numbers.
 */
export class SecretFilter {
  readonly secrets: Secret[] = [];
  /** In a shell command, $TOKEN is the name of a variable and no secret */
  hasShellVariables = false;

  /** Returns what may stay of the value of a secret: nothing, or a placeholder */
  remove(name: string, kind: SecretKind, value: string): string {
    if (
      PLACEHOLDER.test(value) ||
      (this.hasShellVariables && SHELL_VARIABLE.test(value.trim()))
    ) {
      return value;
    }
    const secret = { name: name.trim(), kind };
    if (!this.secrets.some((s) => s.name === secret.name && s.kind === kind)) {
      this.secrets.push(secret);
    }
    return '';
  }

  pair(name: string, value: string, kind: SecretKind): string {
    return isSecretName(name, kind)
      ? this.remove(name, kind, value)
      : this.nested(value);
  }

  /** Rows of a table: names stay, so that the receiver sees what to fill in */
  pairs<T extends { key: string; value: string }>(
    items: T[],
    kind: SecretKind
  ): T[] {
    return items.map((item) => ({
      ...item,
      value: this.pair(item.key, item.value, kind),
    }));
  }

  /**
   * Removes the user name too: some services take a token as the user name, with
   * any or no password
   */
  credentials(name: string, value: string): string {
    const [, user, password] = /^([^:]*):?([\s\S]*)$/.exec(value)!;
    return this.remove(name, 'credentials', password || user) ? value : '';
  }

  /** A URL, also without scheme, or only a path */
  url(text: string): string {
    return text
      .replace(
        /^(\s*)([a-z][a-z\d+.-]*:\/\/)?([^/?#\s]*)@/i,
        (match, space, scheme = '', user: string) => {
          if (!scheme && !user.includes(':')) return match;
          const kept = this.credentials('URL', user);
          return space + scheme + (kept && `${kept}@`);
        }
      )
      .replace(
        /([?&#])([^=&#?]*)=([^&#]*)/g,
        (_, separator, name, value) =>
          separator + this.encodedPair(name, value, 'parameter')
      );
  }

  /** Text of a request body, if its format has names: JSON, form data or multipart */
  body(text: string, kind: SecretKind = 'body'): string {
    if (IS_JSON.test(text) || HAS_SCHEME.test(text)) return this.nested(text);
    if (/^\s*--/.test(text)) {
      return text.replace(
        /(\bname="([^"]*)"[^\r\n]*(?:\r?\n[^\r\n]+)*\r?\n\r?\n)([\s\S]*?)(?=\r?\n--)/gi,
        (_, head, name, value) => head + this.pair(name, value, kind)
      );
    }
    // Also one NAME=value per line
    return text.replace(
      /((?:^|[&\r\n])\s*(?:export\s+)?)([\w.[\]%+-]+)=([^&\r\n]*)/g,
      (_, start, name, value) => start + this.encodedPair(name, value, kind)
    );
  }

  private encodedPair(name: string, value: string, kind: SecretKind): string {
    const plain = decode(value);
    const kept = this.pair(decode(name), plain, kind);
    return `${name}=${kept === plain ? value : encodeURIComponent(kept)}`;
  }

  /** A value without a suspicious name can still be a URL or JSON with secrets */
  private nested(text: string): string {
    if (HAS_SCHEME.test(text)) return this.url(text);
    if (!IS_JSON.test(text)) return text;
    // Not with JSON.parse: large numbers would lose digits
    return text.replace(JSON_ENTRY, (match, first, colon, value) => {
      const source: string = value ?? first;
      const isString = source.startsWith('"');
      const plain = isString ? readJsonString(source) : source;
      const kept = colon
        ? this.pair(readJsonString(first), plain, 'body')
        : this.nested(plain);
      if (kept === plain) return match;
      return (colon ? first + colon : '') + JSON.stringify(kept);
    });
  }
}

/** Runs the filter over a state to share */
export function removeSecrets<T>(
  copy: (filter: SecretFilter) => T
): WithoutSecrets<T> {
  const filter = new SecretFilter();
  return { state: copy(filter), secrets: filter.secrets };
}
