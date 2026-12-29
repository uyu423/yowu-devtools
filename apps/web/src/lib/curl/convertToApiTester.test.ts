import { describe, expect, it, vi } from 'vitest';
import { blockStorage, fillStorage } from '@/test/brokenStorage';
import {
  clearStoredApiTesterState,
  convertToApiTesterState,
  getStoredApiTesterState,
  storeForApiTester,
} from './convertToApiTester';
import { parseCurl } from './parseCurl';
import type { CurlBody, CurlParseResult } from './types';
import { SESSION_KEYS } from '../storageKeys';

function withBody(body?: CurlBody): CurlParseResult {
  const result = parseCurl('curl https://api.test/');
  return { ...result, request: { ...result.request, body } };
}

it.each([
  ['blocked', blockStorage],
  ['full', fillStorage],
])('hands a request over once while the storage is %s', (_, breakStorage) => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  breakStorage();
  storeForApiTester(parseCurl('curl -X PUT https://api.test/'));
  expect(getStoredApiTesterState()).toMatchObject({
    method: 'PUT',
    url: 'https://api.test/',
  });
  clearStoredApiTesterState();
  expect(getStoredApiTesterState()).toBeNull();
});

describe('convertToApiTesterState', () => {
  it('carries over method, URL, query and headers', () => {
    const state = convertToApiTesterState(
      parseCurl("curl -X DELETE 'https://api.test/?a=1&a=2' -H 'X-A: b'")
    );
    expect(state).toMatchObject({
      method: 'DELETE',
      url: 'https://api.test/?a=1&a=2',
      queryParams: [
        { key: 'a', value: '1', enabled: true },
        { key: 'a', value: '2', enabled: true },
      ],
      headers: [{ key: 'X-A', value: 'b', enabled: true }],
      body: { kind: 'none' },
    });
    const ids = [...state.queryParams!, ...state.headers!].map(({ id }) => id);
    expect(new Set(ids).size).toBe(3);
  });

  it.each([
    ['example.com/x?a=1&a=2', 'http://example.com/x?a=1&a=2'],
    ['localhost:3000/x?a=1&a=2', 'http://localhost:3000/x?a=1&a=2'],
    ['HTTPS://example.com/x?a=1&a=2', 'HTTPS://example.com/x?a=1&a=2'],
  ])('reads the address %s like curl does', (address, url) => {
    const state = convertToApiTesterState(parseCurl(`curl '${address}'`));
    expect(state.url).toBe(url);
    expect(state.queryParams).toMatchObject([
      { key: 'a', value: '1' },
      { key: 'a', value: '2' },
    ]);
  });

  it('leaves a missing address empty', () => {
    expect(convertToApiTesterState(parseCurl('curl -v')).url).toBe('');
  });

  it('sends cookies from -b as a Cookie header', () => {
    expect(
      convertToApiTesterState(
        parseCurl("curl https://api.test/ -H 'X-A: b' -b 'a=1;b=2'")
      ).headers
    ).toMatchObject([
      { key: 'X-A', value: 'b' },
      { key: 'Cookie', value: 'a=1; b=2', enabled: true },
    ]);
  });

  it('falls back to GET for a method that API Tester does not offer', () => {
    expect(
      convertToApiTesterState(parseCurl('curl -X PURGE https://api.test/')).method
    ).toBe('GET');
  });

  it('sends a Cookie header only once', () => {
    expect(
      convertToApiTesterState(
        parseCurl("curl https://api.test/ -H 'cookie: a=1' -b 'b=2'")
      ).headers
    ).toMatchObject([{ key: 'cookie', value: 'a=1' }]);
  });

  it('leaves the multipart content type to the browser, which knows the boundary', () => {
    const state = convertToApiTesterState(
      parseCurl(
        "curl https://api.test/ -H 'content-type: multipart/form-data' -H 'X-A: b' -F a=1"
      )
    );
    expect(state.headers).toMatchObject([{ key: 'X-A', value: 'b' }]);
    expect(state.body).toMatchObject({ kind: 'multipart' });
  });

  it('respects an explicit redirect setting', () => {
    const result = withBody();
    result.request.options.followRedirects = false;
    expect(convertToApiTesterState(result).followRedirects).toBe(false);
    result.request.options.followRedirects = true;
    expect(convertToApiTesterState(result).followRedirects).toBe(true);
  });

  it.each([
    [{ kind: 'none' }, { kind: 'none' }],
    [{ kind: 'text', text: 'hi' }, { kind: 'text', text: 'hi' }],
    [{ kind: 'text' }, { kind: 'text', text: '' }],
    [{ kind: 'json', text: '{}' }, { kind: 'json', text: '{}' }],
    [{ kind: 'json' }, { kind: 'json', text: '' }],
    [{ kind: 'urlencoded' }, { kind: 'urlencoded', items: [] }],
    [{ kind: 'multipart' }, { kind: 'none' }],
  ] as [CurlBody, object][])('converts the body %j', (body, expected) => {
    expect(convertToApiTesterState(withBody(body)).body).toEqual(expected);
  });

  it('converts form pairs to enabled items', () => {
    expect(
      convertToApiTesterState(parseCurl("curl https://api.test/ -d 'a=1&b=2'"))
        .body
    ).toMatchObject({
      kind: 'urlencoded',
      items: [
        { key: 'a', value: '1', enabled: true },
        { key: 'b', value: '2', enabled: true },
      ],
    });
  });

  it('keeps multipart text fields and drops files', () => {
    const file = {
      kind: 'file',
      key: 'f',
      path: 'x.png',
      note: 'unsupported-file-path',
    } as const;
    expect(
      convertToApiTesterState(
        withBody({
          kind: 'multipart',
          multipartItems: [file, { kind: 'field', key: 'a', value: '1' }],
        })
      ).body
    ).toEqual({
      kind: 'multipart',
      items: [
        { id: expect.any(String), key: 'a', type: 'text', textValue: '1' },
      ],
    });
    expect(
      convertToApiTesterState(
        withBody({ kind: 'multipart', multipartItems: [file] })
      ).body
    ).toEqual({ kind: 'none' });
  });
});

describe('handover to API Tester', () => {
  it('stores the request for the session until it is cleared', () => {
    expect(getStoredApiTesterState()).toBeNull();
    storeForApiTester(parseCurl("curl https://api.test/ -d '{\"a\":1}'"));
    expect(getStoredApiTesterState()).toMatchObject({
      method: 'POST',
      url: 'https://api.test/',
      body: { kind: 'json', text: '{"a":1}' },
    });
    expect(localStorage).toHaveLength(0);
    clearStoredApiTesterState();
    expect(getStoredApiTesterState()).toBeNull();
  });

  it('ignores a damaged entry', () => {
    sessionStorage.setItem(SESSION_KEYS.apiTester.fromCurl, '{oops');
    expect(getStoredApiTesterState()).toBeNull();
  });
});
