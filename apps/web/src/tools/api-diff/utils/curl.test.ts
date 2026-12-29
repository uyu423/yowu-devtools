import { describe, expect, it } from 'vitest';
import type { HttpMethod, KeyValuePair } from '../types';
import { buildUrl, generateCurl as generate } from './curl';

const kv = (key: string, value: string): KeyValuePair => ({ id: `${key}-${value}`, key, value });
const generateCurl = (
  domain: string,
  path: string,
  method: HttpMethod,
  params: KeyValuePair[],
  headers: KeyValuePair[],
  body = ''
) => generate(domain, { path, method, params, headers, body });

describe('buildUrl', () => {
  it('joins domain and path with exactly one slash', () => {
    expect(buildUrl('https://a.dev', 'users', [])).toBe('https://a.dev/users');
    expect(buildUrl('https://a.dev//', '/users', [])).toBe('https://a.dev/users');
  });

  it('encodes parameters, keeps repeated keys and skips blank keys', () => {
    const url = buildUrl('https://a.dev', '/s', [
      kv('q', 'a&b=c d'),
      kv('id', '1'),
      kv('id', '2'),
      kv('  ', 'ignored'),
      kv('이름', '값'),
    ]);
    expect([...new URL(url).searchParams]).toEqual([
      ['q', 'a&b=c d'],
      ['id', '1'],
      ['id', '2'],
      ['이름', '값'],
    ]);
  });
});

describe('generateCurl', () => {
  it('writes a plain GET without method, body or content type', () => {
    expect(generateCurl('https://a.dev', '/x', 'GET', [], [], '{"a":1}')).toBe(
      "curl \\\n  'https://a.dev/x'"
    );
  });

  it('writes method, headers and body and adds a JSON content type', () => {
    expect(
      generateCurl(
        'https://a.dev',
        '/x',
        'POST',
        [kv('p', '1')],
        [kv('X-Id', '9'), kv('', 'ignored')],
        '{"a":1}'
      ).split(' \\\n  ')
    ).toEqual([
      'curl',
      '-X POST',
      "'https://a.dev/x?p=1'",
      "-H 'X-Id: 9'",
      "-H 'Content-Type: application/json'",
      `-d '{"a":1}'`,
    ]);
  });

  it('keeps a content type the user has set, whatever its case', () => {
    const curl = generateCurl('https://a.dev', '/', 'PUT', [], [kv('content-type', 'text/plain')], 'hi');
    expect(curl.match(/content-type/gi)).toHaveLength(1);
    expect(curl).toContain("-H 'content-type: text/plain'");
  });

  it('escapes single quotes in the body for the shell', () => {
    expect(generateCurl('https://a.dev', '/', 'PATCH', [], [], "it's")).toContain(
      `-d 'it'\\''s'`
    );
  });

  it('escapes single quotes in the URL, parameters and headers for the shell', () => {
    const lines = generateCurl(
      'https://a.dev',
      "/it's",
      'GET',
      [kv('q', "o'neil")],
      [kv("X-'Id", "a'b; echo hi")]
    ).split(' \\\n  ');
    expect(lines).toEqual([
      'curl',
      `'https://a.dev/it'\\''s?q=o'\\''neil'`,
      `-H 'X-'\\''Id: a'\\''b; echo hi'`,
    ]);
  });

  it('omits body and content type when a DELETE has no body', () => {
    const curl = generateCurl('https://a.dev', '/1', 'DELETE', [], [], '');
    expect(curl).toContain('-X DELETE');
    expect(curl).not.toMatch(/-d |Content-Type/);
  });
});
