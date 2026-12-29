import { describe, expect, it } from 'vitest';
import type { ApiTesterState, KeyValueItem, RequestBody } from '../types';
import {
  buildUrlWithParams,
  createKeyValueItem,
  filterSensitiveHeaders,
  formatJson,
  getBaseUrl,
  getContentTypeForBody,
  headersForBody,
  isSensitiveHeader,
  methodSupportsBody,
  minifyJson,
  parseResponseBody,
  parseUrlParams,
  sanitizeUrlAndParams,
  toCurlCommand,
  validateJson,
} from '.';

const pairs = (items: KeyValueItem[]) =>
  items.map(({ key, value, enabled }) => [key, value, enabled]);

const request = (overrides: Partial<ApiTesterState> = {}): ApiTesterState => ({
  method: 'GET',
  url: 'https://api.test/users',
  queryParams: [],
  headers: [],
  body: { kind: 'none' },
  timeoutMs: 1000,
  followRedirects: false,
  credentials: 'omit',
  includeCookies: false,
  selectedMode: 'direct',
  activeTab: 'params',
  responseTab: 'body',
  ...overrides,
});

describe('createKeyValueItem', () => {
  it('creates an enabled empty row with its own id', () => {
    const first = createKeyValueItem();
    const second = createKeyValueItem();
    expect(first).toMatchObject({ key: '', value: '', enabled: true });
    expect(first.id).not.toBe(second.id);
  });
});

describe('parseUrlParams', () => {
  it('decodes parameters and keeps repeated keys in order', () => {
    expect(
      pairs(parseUrlParams('https://api.test/?tag=a&tag=b&q=hello%20world&e='))
    ).toEqual([
      ['tag', 'a', true],
      ['tag', 'b', true],
      ['q', 'hello world', true],
      ['e', '', true],
    ]);
  });

  it('returns no parameters for an invalid URL', () => {
    expect(parseUrlParams('not a url?a=1')).toEqual([]);
  });
});

describe('buildUrlWithParams', () => {
  it('replaces the query with enabled, named parameters and encodes them', () => {
    const url = buildUrlWithParams('https://api.test/x?old=1', [
      createKeyValueItem('q', 'a&b=c'),
      createKeyValueItem('tag', '1'),
      createKeyValueItem('tag', '2'),
      createKeyValueItem('off', '1', false),
      createKeyValueItem('', 'no name'),
    ]);
    expect(url).toBe('https://api.test/x?q=a%26b%3Dc&tag=1&tag=2');
  });

  it('returns an invalid base URL unchanged', () => {
    expect(buildUrlWithParams('nope', [])).toBe('nope');
  });
});

describe('getBaseUrl', () => {
  it('removes query and fragment but keeps the port', () => {
    expect(getBaseUrl('http://localhost:8080/a/b?x=1#top')).toBe(
      'http://localhost:8080/a/b'
    );
  });

  it.each([
    ['localhost:3000/api?x=1', 'http://localhost:3000/api'],
    [' localhost:3000/api', 'http://localhost:3000/api'],
    ['api.test:8443', 'http://api.test:8443/'],
    ['127.0.0.1:8080/a', 'http://127.0.0.1:8080/a'],
  ])('reads %j as host and port, not as a scheme', (url, expected) => {
    expect(getBaseUrl(url)).toBe(expected);
  });

  it('cuts the query from text that is not a full URL', () => {
    expect(getBaseUrl('/users?x=1')).toBe('/users');
  });
});

describe('sanitizeUrlAndParams', () => {
  it('moves URL parameters into the list after the existing ones', () => {
    const existing = [createKeyValueItem('page', '2'), createKeyValueItem()];
    const result = sanitizeUrlAndParams('https://api.test/x?q=1', existing);
    expect(result.sanitizedUrl).toBe('https://api.test/x');
    expect(pairs(result.mergedParams)).toEqual([
      ['page', '2', true],
      ['', '', true],
      ['q', '1', true],
    ]);
  });

  it('does not duplicate a parameter that is already in the list', () => {
    const existing = [createKeyValueItem('q', '1')];
    const { mergedParams } = sanitizeUrlAndParams(
      'https://api.test/x?q=1',
      existing
    );
    expect(mergedParams).toEqual(existing);
  });

  it('keeps edited and disabled parameters instead of the old URL query', () => {
    const existing = [
      createKeyValueItem('page', '99'),
      createKeyValueItem('b', '2', false),
    ];
    const result = sanitizeUrlAndParams('https://api.test/x?page=1&b=2', existing);
    expect(result).toEqual({
      sanitizedUrl: 'https://api.test/x',
      mergedParams: existing,
    });
  });

  it('keeps every value of a repeated key', () => {
    const url = 'https://api.test/x?tag=a&tag=b';
    const listed = sanitizeUrlAndParams(url, parseUrlParams(url));
    const unlisted = sanitizeUrlAndParams(url, []);
    for (const { mergedParams } of [listed, unlisted]) {
      expect(pairs(mergedParams)).toEqual([
        ['tag', 'a', true],
        ['tag', 'b', true],
      ]);
    }
  });

  it('adds the scheme that is missing before a host and port', () => {
    expect(sanitizeUrlAndParams('localhost:3000/api', []).sanitizedUrl).toBe(
      'http://localhost:3000/api'
    );
  });

  it.each(['https://api.test/x', 'not a url'])(
    'leaves %s and its parameters untouched',
    (url) => {
      const existing = [createKeyValueItem('a', '1')];
      expect(sanitizeUrlAndParams(url, existing)).toEqual({
        sanitizedUrl: url,
        mergedParams: existing,
      });
    }
  );
});

describe('toCurlCommand', () => {
  it('writes method, encoded URL, headers, body and redirect option', () => {
    const command = toCurlCommand(
      request({
        method: 'POST',
        queryParams: [createKeyValueItem('q', 'a b')],
        headers: [
          createKeyValueItem('X-Name', "O'Brien"),
          createKeyValueItem('X-Off', '1', false),
        ],
        body: { kind: 'json', text: '{"a":1}' },
        followRedirects: true,
      })
    );
    expect(command).toBe(
      [
        "curl -X POST 'https://api.test/users?q=a+b'",
        "  -H 'X-Name: O'\\''Brien'",
        `  -d '{"a":1}'`,
        '  -L',
      ].join(' \\\n')
    );
  });

  it('does not reveal cookie values', () => {
    const command = toCurlCommand(
      request({ headers: [createKeyValueItem('Cookie', 'session=secret')] })
    );
    expect(command).not.toContain('secret');
    expect(command).toContain("-H 'Cookie: <your cookies>'");
  });

  it('uses double quotes and caret line breaks on Windows', () => {
    const command = toCurlCommand(
      request({ method: 'PUT', body: { kind: 'text', text: 'say "hi"' } }),
      'windows'
    );
    expect(command).toBe(
      'curl -X PUT "https://api.test/users" ^\n  -d "say \\"hi\\""'
    );
  });

  it('omits the data option for an empty text body', () => {
    const command = toCurlCommand(
      request({ method: 'POST', body: { kind: 'text', text: '' } })
    );
    expect(command).toBe("curl -X POST 'https://api.test/users'");
  });

  it('writes only enabled, named form fields', () => {
    const command = toCurlCommand(
      request({
        method: 'POST',
        body: {
          kind: 'urlencoded',
          items: [
            createKeyValueItem('name', 'a&b'),
            createKeyValueItem('off', '1', false),
            createKeyValueItem('', 'x'),
          ],
        },
      })
    );
    expect(command.split(' \\\n').slice(1)).toEqual([
      "  --data-urlencode 'name=a&b'",
    ]);
  });

  it('writes multipart text fields and file references', () => {
    const command = toCurlCommand(
      request({
        method: 'POST',
        body: {
          kind: 'multipart',
          items: [
            { id: '1', key: 'title', type: 'text', textValue: 'Hi' },
            { id: '2', key: 'empty', type: 'text' },
            { id: '3', key: 'photo', type: 'file', fileName: 'me.png' },
          ],
        },
      })
    );
    expect(command.split(' \\\n').slice(1)).toEqual([
      "  -F 'title=Hi'",
      "  -F 'empty='",
      "  -F 'photo=@me.png'",
    ]);
  });
});

describe('content type in cURL commands', () => {
  const json = createKeyValueItem('content-type', 'application/json');

  it('leaves the multipart boundary to curl', () => {
    const command = toCurlCommand(
      request({
        method: 'POST',
        headers: [json, createKeyValueItem('X-A', 'b')],
        body: {
          kind: 'multipart',
          items: [{ id: '1', key: 'title', type: 'text', textValue: 'Hi' }],
        },
      })
    );
    expect(command.split(' \\\n').slice(1)).toEqual([
      "  -H 'X-A: b'",
      "  -F 'title=Hi'",
    ]);
  });

  it('does not label form fields as JSON', () => {
    const command = toCurlCommand(
      request({
        method: 'POST',
        headers: [json],
        body: { kind: 'urlencoded', items: [createKeyValueItem('a', '1')] },
      })
    );
    expect(command.split(' \\\n').slice(1)).toEqual([
      "  -H 'content-type: application/x-www-form-urlencoded'",
      "  --data-urlencode 'a=1'",
    ]);
  });
});

describe('request body rules', () => {
  it('corrects only content types that contradict the body', () => {
    const rows = [
      createKeyValueItem('Content-Type', 'Application/JSON; charset=utf-8'),
      createKeyValueItem('X-A', 'application/json'),
      createKeyValueItem(
        'content-type',
        'application/x-www-form-urlencoded; charset=euc-kr'
      ),
    ];
    const [json, other, form] = rows;
    expect(headersForBody(rows, { kind: 'json', text: '' })).toEqual(rows);
    expect(headersForBody(rows, { kind: 'urlencoded', items: [] })).toEqual([
      { ...json, value: 'application/x-www-form-urlencoded' },
      other,
      form,
    ]);
    expect(headersForBody(rows, { kind: 'multipart', items: [] })).toEqual([other]);
  });

  it('allows a body only for POST, PUT, PATCH and DELETE', () => {
    expect(
      (['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const).filter(
        methodSupportsBody
      )
    ).toEqual(['POST', 'PUT', 'PATCH', 'DELETE']);
  });

  it.each<[RequestBody, string | null]>([
    [{ kind: 'json', text: '' }, 'application/json'],
    [{ kind: 'text', text: '' }, 'text/plain'],
    [{ kind: 'urlencoded', items: [] }, 'application/x-www-form-urlencoded'],
    // The browser adds the multipart boundary itself
    [{ kind: 'multipart', items: [] }, null],
    [{ kind: 'none' }, null],
  ])('chooses the content type for %o', (body, expected) => {
    expect(getContentTypeForBody(body)).toBe(expected);
  });
});

describe('JSON helpers', () => {
  it('accepts valid and blank JSON', () => {
    expect(validateJson('[1, null]')).toEqual({ valid: true });
    expect(validateJson('  \n')).toEqual({ valid: true });
  });

  it('explains why JSON is invalid', () => {
    const result = validateJson('{"a":}');
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/unexpected token/i);
  });

  it('formats and minifies without changing the data', () => {
    expect(formatJson('{"a":[1]}')).toBe('{\n  "a": [\n    1\n  ]\n}');
    expect(formatJson('{"a":1}', 4)).toBe('{\n    "a": 1\n}');
    expect(minifyJson('{ "a" : [ 1, 2 ] }')).toBe('{"a":[1,2]}');
  });

  it('keeps numbers that JavaScript would change, because the result is sent', () => {
    expect(formatJson('{"id":9007199254740993,"max":1e400}')).toBe(
      '{\n  "id": 9007199254740993,\n  "max": 1e400\n}'
    );
    expect(minifyJson('[ 12345678901234567890, 0.1234567890123456789 ]')).toBe(
      '[12345678901234567890,0.1234567890123456789]'
    );
  });

  it('returns broken JSON unchanged', () => {
    expect(formatJson('{oops')).toBe('{oops');
    expect(minifyJson('{oops')).toBe('{oops');
  });
});

describe('parseResponseBody', () => {
  const text = (data: string) => ({ kind: 'text' as const, data });

  it('treats a missing body as empty text', () => {
    expect(parseResponseBody(undefined)).toEqual({ type: 'text', data: '' });
  });

  it('turns base64 images into data URLs and other base64 into binary', () => {
    const body = { kind: 'base64' as const, data: 'AAEC' };
    expect(parseResponseBody(body, 'image/png')).toEqual({
      type: 'image',
      data: 'data:image/png;base64,AAEC',
    });
    expect(parseResponseBody(body, 'application/pdf')).toEqual({
      type: 'binary',
      data: 'AAEC',
    });
    expect(parseResponseBody(body)).toEqual({ type: 'binary', data: 'AAEC' });
  });

  it.each(['image/png', 'application/pdf', undefined])(
    'treats an empty %s body as empty text',
    (type) => {
      const body = { kind: 'base64' as const, data: '' };
      expect(parseResponseBody(body, type)).toEqual({ type: 'text', data: '' });
    }
  );

  it('formats JSON content types, including vendor types', () => {
    expect(
      parseResponseBody(text('{"a":9007199254740993}'), 'application/problem+JSON')
    ).toEqual({ type: 'json', data: '{\n  "a": 9007199254740993\n}' });
  });

  it('shows malformed JSON as text', () => {
    expect(parseResponseBody(text('{"a"'), 'application/json')).toEqual({
      type: 'text',
      data: '{"a"',
    });
  });

  it.each(['application/yaml', 'text/x-yml'])('recognises %s', (type) => {
    expect(parseResponseBody(text('a: 1'), type)).toEqual({
      type: 'yaml',
      data: 'a: 1',
    });
  });

  it.each([
    [' {"a":1}', '{\n  "a": 1\n}'],
    ['[1,2]', '[\n  1,\n  2\n]'],
  ])('detects JSON %s without a content type', (data, formatted) => {
    expect(parseResponseBody(text(data))).toEqual({ type: 'json', data: formatted });
  });

  it.each(['{not json}', 'key: value', 'plain', ''])(
    'keeps %j as text',
    (data) => {
      expect(parseResponseBody(text(data), 'text/plain')).toEqual({
        type: 'text',
        data,
      });
    }
  );
});

describe('sensitive headers', () => {
  it('recognises credentials regardless of case', () => {
    expect(isSensitiveHeader('Authorization')).toBe(true);
    expect(isSensitiveHeader('X-API-KEY')).toBe(true);
    expect(isSensitiveHeader('Accept')).toBe(false);
  });

  const headers = ['Authorization', 'Cookie', 'X-Api-Key', 'Accept'].map((key) =>
    createKeyValueItem(key, 'v')
  );
  const keys = (items: KeyValueItem[]) => items.map((item) => item.key);

  it('removes credentials by default', () => {
    expect(keys(filterSensitiveHeaders(headers))).toEqual(['Accept']);
  });

  it('keeps only the credentials that were asked for', () => {
    expect(keys(filterSensitiveHeaders(headers, true))).toEqual([
      'Authorization',
      'X-Api-Key',
      'Accept',
    ]);
    expect(keys(filterSensitiveHeaders(headers, false, true))).toEqual([
      'Cookie',
      'Accept',
    ]);
  });
});
