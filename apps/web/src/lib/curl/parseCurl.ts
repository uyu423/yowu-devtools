/**
 * cURL Parser - Main parsing logic
 * 
 * Parses cURL commands into structured data.
 */

import type {
  CurlParseResult,
  CurlRequest,
  CurlBody,
  CurlHeader,
  CurlMultipartItem,
  CurlUrlencodedItem,
  CurlWarning,
  BodyKind,
} from './types';
import { isSecretName } from '../secrets';
import {
  extractCurlCommand,
  normalizeLineContinuations,
  tokenize,
  type Token,
} from './tokenizer';

/**
 * Normalize cURL command
 * - Remove line continuations
 * - Clean up whitespace
 * - Preserve structure
 */
export function normalizeCurl(input: string): string {
  return normalizeLineContinuations(input)
    .split(/\s+/)
    .join(' ')
    .trim();
}

/**
 * Decode URL for display
 */
export function decodeUrl(url: string): string {
  try {
    return decodeURIComponent(url);
  } catch {
    return url;
  }
}

/**
 * Encode URL for export
 */
export function encodeUrl(url: string): string {
  try {
    return encodeURIComponent(url);
  } catch {
    return url;
  }
}

/**
 * Decode cookie value
 */
export function decodeCookie(cookie: string): string {
  try {
    return decodeURIComponent(cookie);
  } catch {
    return cookie;
  }
}

/**
 * Parse cookie string (e.g., "a=b; c=d")
 */
function parseCookieString(cookieStr: string): Array<{ key: string; value: string }> {
  const items: Array<{ key: string; value: string }> = [];
  const parts = cookieStr.split(';');
  
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex < 0) {
      // No equals sign, treat as key with empty value
      items.push({ key: trimmed, value: '' });
    } else {
      const key = trimmed.slice(0, eqIndex).trim();
      const value = trimmed.slice(eqIndex + 1).trim();
      items.push({ key, value });
    }
  }
  
  return items;
}

/**
 * Extract query parameters from URL
 */
function extractQueryParams(url: string): Array<{ key: string; value: string; enabled: boolean }> {
  try {
    const urlObj = new URL(url);
    const params: Array<{ key: string; value: string; enabled: boolean }> = [];
    urlObj.searchParams.forEach((value, key) => {
      params.push({ key, value, enabled: true });
    });
    return params;
  } catch {
    // Invalid URL, try manual parsing
    const queryIndex = url.indexOf('?');
    if (queryIndex < 0) return [];
    
    return parseFormPairs(url.slice(queryIndex + 1).split('#')[0]).map(
      (item) => ({ ...item, enabled: true })
    );
  }
}

/**
 * Detect body type from content and headers
 */
function detectBodyType(
  content: string,
  headers: CurlHeader[]
): BodyKind {
  // Check Content-Type header
  const contentTypeHeader = findHeader(headers, 'content-type');
  
  if (contentTypeHeader) {
    const contentType = contentTypeHeader.value.toLowerCase();
    if (contentType.includes('application/json')) {
      return 'json';
    }
    if (contentType.includes('application/x-www-form-urlencoded')) {
      return 'urlencoded';
    }
    if (contentType.includes('multipart/form-data')) {
      return 'multipart';
    }
  }
  
  // Try to detect JSON
  const trimmed = content.trim();
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // Not valid JSON
    }
  }
  
  // Check if it looks like URL-encoded
  if (content.includes('=') && !content.includes('\n')) {
    return 'urlencoded';
  }
  
  return 'text';
}

/** Decodes form data; bytes that are not valid UTF-8 stay encoded */
function decodeFormText(text: string): string {
  return text.replace(/\+/g, ' ').replace(/(?:%[\da-f]{2})+/gi, decodeUrl);
}

/**
 * Parse URL-encoded data (a query string or a form body)
 */
function parseFormPairs(content: string): CurlUrlencodedItem[] {
  return content.split('&').map((pair) => {
    const [, key, value = ''] = /^([^=]*)(?:=([\s\S]*))?$/.exec(pair)!;
    return { key: decodeFormText(key), value: decodeFormText(value) };
  });
}

/** Encodes text the way --data-urlencode does */
function encodeFormText(text: string): string {
  return encodeUrl(text)
    .replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16)}`)
    .replace(/%20/g, '+');
}

/**
 * Split a raw multipart body, as copied from a browser, into its parts
 */
function parseMultipartBody(
  content: string,
  headers: CurlHeader[]
): CurlMultipartItem[] {
  const boundary = /boundary="?([^";]+)/i.exec(
    findHeader(headers, 'content-type')?.value ?? ''
  )?.[1];
  if (!boundary) return [];

  const items: CurlMultipartItem[] = [];
  for (const part of content.split(`--${boundary}`).slice(1)) {
    const [, head, value] =
      /^\r?\n([\s\S]*?)\r?\n\r?\n([\s\S]*?)\r?\n$/.exec(part) ?? [];
    const key = /[;\s]name="([^"]*)"/i.exec(head)?.[1];
    if (key === undefined) continue;
    const filename = /[;\s]filename="([^"]*)"/i.exec(head)?.[1];
    items.push(
      filename === undefined
        ? { kind: 'field', key, value }
        : {
            kind: 'file',
            key,
            filename,
            path: filename,
            note: 'unsupported-file-path',
          }
    );
  }
  return items;
}

/**
 * Parse the value of -F: name=content, name=@file or name=<file, optionally
 * followed by attributes such as ;type=text/plain
 */
function parseFormField(field: string): CurlMultipartItem | null {
  const [, key, marker, content] =
    /^([^=]*)=([@<]?)([\s\S]*)$/.exec(field) ?? [];
  if (key === undefined) return null;

  const [, quoted, plain, attributes] =
    /^(?:"((?:\\[\s\S]|[^"\\])*)"|([^;]*))([\s\S]*)$/.exec(content)!;
  const value = quoted?.replace(/\\([\s\S])/g, '$1') ?? plain;
  if (!marker) return { kind: 'field', key, value };

  const filename = /;\s*filename="?([^";]*)/.exec(attributes)?.[1];
  return {
    kind: 'file',
    key,
    path: value,
    ...(filename && { filename }),
    note: 'unsupported-file-path',
  };
}

function findHeader(
  headers: CurlHeader[],
  name: string
): CurlHeader | undefined {
  return headers.find((header) => header.key.toLowerCase() === name);
}

function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
}

/** Adds data to the query of a URL, in front of the fragment (-G) */
function appendQuery(url: string, data: string): string {
  if (!data) return url;
  const [, base, fragment] = /^([^#]*)([\s\S]*)$/.exec(url)!;
  const separator = !base.includes('?') ? '?' : /[?&]$/.test(base) ? '' : '&';
  return `${base}${separator}${data}${fragment}`;
}

export const HTTP_METHODS = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS',
];

/** Options that take a value, from `curl --help all` */
const SHORT_OPTIONS_WITH_VALUE = 'EKCbcdDFPHhmoxUQreXYytzTuAw';
const LONG_OPTIONS_WITH_VALUE = new Set(
  `
  abstract-unix-socket alt-svc aws-sigv4 cacert capath cert cert-type ciphers
  config connect-timeout connect-to continue-at cookie cookie-jar
  create-file-mode crlfile curves data data-ascii data-binary data-raw
  data-urlencode delegation dns-interface dns-ipv4-addr dns-ipv6-addr
  dns-servers doh-url dump-header ech egd-file engine etag-compare etag-save
  expect100-timeout form form-string ftp-account ftp-alternative-to-user
  ftp-method ftp-port ftp-ssl-ccc-mode happy-eyeballs-timeout-ms
  haproxy-clientip header help hostpubmd5 hostpubsha256 hsts interface ip-tos
  ipfs-gateway json keepalive-cnt keepalive-time key key-type krb libcurl
  limit-rate local-port login-options mail-auth mail-from mail-rcpt
  max-filesize max-redirs max-time netrc-file noproxy oauth2-bearer output
  output-dir parallel-max pass pinnedpubkey preproxy proto proto-default
  proto-redir proxy proxy-cacert proxy-capath proxy-cert proxy-cert-type
  proxy-ciphers proxy-crlfile proxy-header proxy-key proxy-key-type proxy-pass
  proxy-pinnedpubkey proxy-service-name proxy-tls13-ciphers proxy-tlsauthtype
  proxy-tlspassword proxy-tlsuser proxy-user proxy1.0 pubkey quote random-file
  range rate referer request request-target resolve retry retry-delay
  retry-max-time sasl-authzid service-name sigalgs socks4 socks4a socks5
  socks5-gssapi-service socks5-hostname speed-limit speed-time ssl-sessions
  stderr telnet-option tftp-blksize time-cond tls-max tls13-ciphers
  tlsauthtype tlspassword tlsuser trace trace-ascii trace-config unix-socket
  upload-file upload-flags url url-query user user-agent variable
  vlan-priority write-out
`
    .trim()
    .split(/\s+/)
);

const LONG_NAMES: Record<string, string> = {
  A: 'user-agent',
  E: 'cert',
  F: 'form',
  G: 'get',
  H: 'header',
  I: 'head',
  K: 'config',
  L: 'location',
  U: 'proxy-user',
  X: 'request',
  b: 'cookie',
  d: 'data',
  e: 'referer',
  k: 'insecure',
  u: 'user',
  x: 'proxy',
  ':': 'next',
};

interface CurlArgument {
  option: string | null; // long name without dashes, or null for a URL
  value: string;
  expands?: boolean;
  word: number; // index of the word that has the value
  offset: number; // where the value starts in this word
}

/** Shell operators, or a second curl, that end the command */
const COMMAND_END = /^(?:[|&;]+|curl(?:\.exe)?)$/;

/**
 * Read the words after "curl" as options and URLs, the way curl does:
 * -sLd x is -s -L -d x, and -XPUT is -X PUT.
 *
 * @param allCommands - Go on after the end of the first command
 */
export function readArguments(
  tokens: Token[],
  allCommands = false
): CurlArgument[] {
  const args: CurlArgument[] = [];
  let optionsEnded = false;

  for (let i = 0; i < tokens.length; i++) {
    const { value: word, quoted, expands } = tokens[i];
    // An option without its value is ignored
    const pushWithNext = (option: string) => {
      const next = tokens[++i];
      if (next) {
        const { value, expands } = next;
        args.push({ option, value, expands, word: i, offset: 0 });
      }
    };

    if (optionsEnded || !word.startsWith('-') || word === '-') {
      if (!quoted && COMMAND_END.test(word)) {
        if (!allCommands) break;
        optionsEnded = false;
        continue;
      }
      args.push({ option: null, value: word, expands, word: i, offset: 0 });
    } else if (word === '--') {
      optionsEnded = true;
    } else if (word.startsWith('--')) {
      const option = word.slice(2);
      if (LONG_OPTIONS_WITH_VALUE.has(option)) pushWithNext(option);
      else args.push({ option, value: '', word: i, offset: word.length });
    } else {
      for (let j = 1; j < word.length; j++) {
        const option = LONG_NAMES[word[j]] ?? word[j];
        if (SHORT_OPTIONS_WITH_VALUE.includes(word[j])) {
          const offset = j + 1;
          const value = word.slice(offset);
          if (value) args.push({ option, value, expands, word: i, offset });
          else pushWithNext(option);
          break;
        }
        args.push({ option, value: '', word: i, offset: word.length });
      }
    }
  }
  return args;
}

/**
 * Main parsing function
 */
export function parseCurl(input: string): CurlParseResult {
  const original = input.trim();
  const normalized = normalizeLineContinuations(original);
  
  // Extract cURL command if mixed with other text
  const words = tokenize(extractCurlCommand(original) ?? original);
  
  if (words.length === 0 || !/^curl(\.exe)?$/.test(words[0].value)) {
    throw new Error('Invalid cURL command: must start with "curl"');
  }
  
  const warnings: CurlWarning[] = [];
  const request: CurlRequest = {
    method: 'GET',
    url: '',
    urlDecoded: undefined,
    query: [],
    headers: [],
    cookies: undefined,
    body: undefined,
    options: {},
  };
  
  let method: CurlRequest['method'] | undefined;
  let isHead = false;
  let isGet = false;
  let isJson = false;
  let isUrlencoded = false;
  let bodyContent: string | undefined;
  let hasDataFile = false;
  let multipartItems: CurlMultipartItem[] | undefined;
  const urls: string[] = [];
  const cookieFlags: string[] = [];
  const optionHeaders: CurlHeader[] = [];

  const addHeader = (list: CurlHeader[], key: string, value: string) =>
    list.push({ key, value, enabled: true, sensitive: isSecretName(key, 'header') });
  // curl joins all data options with "&", except --json
  const addData = (data: string, separator = '&') => {
    bodyContent =
      bodyContent === undefined ? data : `${bodyContent}${separator}${data}`;
  };
  const warnDataFile = (value: string) => {
    hasDataFile = true;
    warnings.push({
      code: 'UNSUPPORTED_DATA_FILE',
      message: `Data file not supported: ${value}. Please paste data directly.`,
    });
  };

  for (const { option, value, expands } of readArguments(words.slice(1))) {
    if (option === 'next') break; // A separate request
    if (expands) {
      warnings.push({
        code: 'SHELL_EXPANSION',
        message: `Shell expansion detected: ${value}. Variable substitution is not supported.`,
      });
    }
    switch (option) {
      case null:
      case 'url':
        if (value) urls.push(value);
        break;

      case 'request': {
        const upper = value.toUpperCase();
        const isKnown = HTTP_METHODS.includes(upper);
        method = (isKnown ? upper : value) || undefined;
        if (method && !isKnown) {
          warnings.push({
            code: 'UNSUPPORTED_METHOD',
            message: `Method ${method} is not supported in API Tester.`,
          });
        }
        break;
      }
      case 'head':
        isHead = true;
        break;
      case 'get':
        isGet = true;
        break;

      case 'header': {
        const colonIndex = value.indexOf(':');
        if (colonIndex >= 0) {
          addHeader(
            request.headers,
            value.slice(0, colonIndex).trim(),
            value.slice(colonIndex + 1).trim()
          );
        }
        break;
      }
      case 'user-agent':
        if (value) addHeader(optionHeaders, 'User-Agent', value);
        break;
      case 'referer': {
        const referer = value.replace(/;auto$/, '');
        if (referer) addHeader(optionHeaders, 'Referer', referer);
        break;
      }

      case 'cookie': {
        // File paths typically look like: /path/to/file.txt, cookies.txt, ./file, etc.
        // Cookie strings contain key=value pairs separated by semicolons
        const looksLikeFilePath =
          !value.includes('=') &&
          (/\.(txt|cookie)$/.test(value) ||
            /^(\/|\.\.?\/|[a-zA-Z]:\\)/.test(value)); // Windows path like C:\
        if (looksLikeFilePath) {
          warnings.push({
            code: 'UNSUPPORTED_COOKIE_FILE',
            message: `Cookie file not supported: ${value}. Please paste cookie string directly.`,
          });
        } else if (value) {
          cookieFlags.push(value);
        }
        break;
      }

      case 'data':
      case 'data-ascii':
      case 'data-binary':
        if (value.startsWith('@')) warnDataFile(value);
        else addData(value);
        break;
      case 'data-raw':
        addData(value);
        break;
      case 'data-urlencode': {
        // content, =content, name=content, @file or name@file
        const [, name, separator, content] =
          /^([^=]*)(=)([\s\S]*)$/.exec(value) ??
          /^([^@]*)(@)([\s\S]*)$/.exec(value) ??
          ['', '', '', value];
        if (separator === '@') {
          warnDataFile(value);
        } else {
          isUrlencoded = true;
          addData((name && `${name}=`) + encodeFormText(content));
        }
        break;
      }
      case 'json':
        isJson = true;
        if (value.startsWith('@')) warnDataFile(value);
        else addData(value, '');
        break;

      case 'form': {
        multipartItems ??= [];
        const item = parseFormField(value);
        if (item) multipartItems.push(item);
        break;
      }
      case 'form-string': {
        multipartItems ??= [];
        const [, key, content] = /^([^=]*)=([\s\S]*)$/.exec(value) ?? [];
        if (key !== undefined) {
          multipartItems.push({ kind: 'field', key, value: content });
        }
        break;
      }

      case 'location':
      case 'location-trusted':
        request.options.followRedirects = true;
        break;
      case 'insecure':
        request.options.insecureTLS = true;
        warnings.push({
          code: 'INSECURE_TLS',
          message: 'Insecure TLS (-k) is not supported in browser. Use Extension mode for local testing.',
        });
        break;
      case 'compressed':
        request.options.compressed = true;
        break;

      case 'user': {
        const colonIndex = value.indexOf(':');
        if (colonIndex >= 0) {
          request.options.basicAuth = {
            user: value.slice(0, colonIndex),
            password: value.slice(colonIndex + 1),
          };
          addHeader(
            optionHeaders,
            'Authorization',
            `Basic ${encodeBase64(value)}`
          );
        }
        break;
      }

      case 'config':
        warnings.push({
          code: 'UNSUPPORTED_CONFIG_FILE',
          message: `Config file not supported: ${value}. Please paste command directly.`,
        });
        break;
    }
  }

  // Headers that options imply; an explicit -H wins, as in curl
  if (isJson) {
    addHeader(optionHeaders, 'Content-Type', 'application/json');
    addHeader(optionHeaders, 'Accept', 'application/json');
  }
  for (const header of optionHeaders) {
    if (!findHeader(request.headers, header.key.toLowerCase())) {
      request.headers.push(header);
    }
  }

  // Cookies: curl ignores -b when there is a Cookie header
  const cookieHeaders = request.headers
    .filter((header) => header.key.toLowerCase() === 'cookie')
    .map((header) => header.value);
  const cookieStrings = cookieHeaders.length > 0 ? cookieHeaders : cookieFlags;
  if (cookieStrings.length > 0) {
    const raw = cookieStrings.join('; ');
    request.cookies = {
      raw,
      items: parseCookieString(raw).map((item) => ({ ...item, sensitive: true })),
      source: cookieHeaders.length > 0 ? 'cookie-header' : 'cookie-flag',
    };
  }

  // URL: the first argument that is one, or a host without scheme
  request.url = urls.find((url) => /^https?:\/\//i.test(url)) ?? urls[0] ?? '';
  // -G sends the data in the query instead of the body
  const dataInQuery = isGet && !multipartItems;
  if (dataInQuery && bodyContent !== undefined) {
    request.url = appendQuery(request.url, bodyContent);
    bodyContent = undefined;
  }
  if (request.url) {
    request.query = extractQueryParams(request.url);
    request.urlDecoded = /^https?:\/\//i.test(request.url)
      ? decodeUrl(request.url)
      : request.url;
  }

  // Method: explicit, or what the other options imply
  const hasBody =
    multipartItems !== undefined || bodyContent !== undefined || hasDataFile;
  request.method =
    method ?? (isHead ? 'HEAD' : hasBody && !dataInQuery ? 'POST' : 'GET');

  // Body
  if (multipartItems) {
    request.body = { kind: 'multipart', multipartItems };
  } else if (bodyContent !== undefined) {
    request.body = createBody(
      bodyContent,
      isUrlencoded
        ? 'urlencoded'
        : detectBodyType(bodyContent, request.headers),
      request.headers
    );
  }

  return {
    original,
    normalized,
    request,
    warnings,
  };
}

function createBody(
  content: string,
  kind: BodyKind,
  headers: CurlHeader[]
): CurlBody {
  if (kind === 'urlencoded') {
    return { kind, urlencodedItems: parseFormPairs(content) };
  }
  if (kind === 'multipart') {
    const multipartItems = parseMultipartBody(content, headers);
    return multipartItems.length > 0
      ? { kind, multipartItems }
      : { kind: 'text', text: content };
  }
  return { kind, text: content };
}
