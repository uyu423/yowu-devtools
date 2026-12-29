import { describe, expect, it } from 'vitest';
import { checkTimes, decodeJwt, formatClaimTime } from './decode';

const encode = (text: string) =>
  btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

describe('decodeJwt', () => {
  it('reads the example of RFC 7519, section 3.1', () => {
    const [header, payload, signature] = [
      'eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9',
      'eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ',
      'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
    ];
    expect(decodeJwt(`\n${header}.${payload}.${signature} `)).toEqual({
      jwt: {
        header: { typ: 'JWT', alg: 'HS256' },
        payload: {
          iss: 'joe',
          exp: 1300819380,
          'http://example.com/is_root': true,
        },
        raw: { header, payload, signature },
      },
    });
  });

  it.each([
    ['format', 'a.b'],
    ['format', 'a.b.c.d.e'],
    ['header', '%%.e30.x'],
    ['headerNotObject', `${encode('[1]')}.e30.x`],
    ['payload', `e30.${encode('{oops')}.x`],
    ['payloadNotObject', `e30.${encode('null')}.x`],
    ['payloadNotObject', `e30.${encode('"text"')}.x`],
  ])('reports "%s" for %s', (error, token) => {
    expect(decodeJwt(token)).toEqual({ error });
  });
});

describe('checkTimes', () => {
  it.each([
    [{}, false, false],
    [{ exp: 101 }, false, false],
    [{ exp: 100 }, true, false],
    [{ nbf: 100 }, false, false],
    [{ nbf: 101 }, false, true],
    [{ exp: 99, nbf: 101 }, true, true],
  ])('at 100 seconds: %j', (claims, isExpired, isNotYetValid) => {
    expect(checkTimes(claims, 100)).toEqual({
      isExpired,
      isNotYetValid,
      isValid: !isExpired && !isNotYetValid,
    });
  });
});

it('writes times in the language of the page and leaves other values', () => {
  // Noon, so that the year is the same in every time zone
  expect(formatClaimTime(1750075200, 'en-US')).toMatch(/^6\/1[567]\/2025, /);
  expect(formatClaimTime(1750075200, 'ko-KR')).toMatch(/^2025\. 6\. 1[567]\. 오/);
  expect(formatClaimTime('soon', 'en-US')).toBe('soon');
});
