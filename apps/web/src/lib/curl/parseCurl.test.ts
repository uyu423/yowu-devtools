import { describe, expect, it } from 'vitest';
import {
  decodeCookie,
  decodeUrl,
  encodeUrl,
  normalizeCurl,
  parseCurl,
} from './parseCurl';

const URL_ = 'https://api.test/items';
const request = (args: string) => parseCurl(`curl ${args}`).request;
const codes = (args: string) =>
  parseCurl(`curl ${args}`).warnings.map((warning) => warning.code);

describe('parseCurl: command and URL', () => {
  it('defaults to a GET request without body', () => {
    expect(request(URL_)).toEqual({
      method: 'GET',
      url: URL_,
      urlDecoded: URL_,
      query: [],
      headers: [],
      cookies: undefined,
      body: undefined,
      options: {},
    });
  });

  it.each(['', '   ', 'wget https://a.test', 'https://a.test'])(
    'rejects %j',
    (input) => {
      expect(() => parseCurl(input)).toThrow('must start with "curl"');
    }
  );

  it('parses a command copied from the browser over several lines', () => {
    const input = [
      `  curl '${URL_}?page=1' \\`,
      "  -H 'accept: application/json' \\",
      "  -H 'origin: https://app.test' \\",
      `  --data-raw '{"name":"요우 \\u0041"}' \\`,
      '  --compressed  ',
    ].join('\n');
    const result = parseCurl(input);

    expect(result.original).toBe(input.trim());
    expect(result.normalized).not.toContain('\n');
    expect(result.request).toMatchObject({
      method: 'POST',
      url: `${URL_}?page=1`,
      headers: [
        { key: 'accept', value: 'application/json' },
        { key: 'origin', value: 'https://app.test' },
      ],
      body: { kind: 'json', text: '{"name":"요우 \\u0041"}' },
      options: { compressed: true },
    });
  });

  it('accepts Windows line endings in a continued command', () => {
    expect(
      parseCurl(`curl -X PUT \\\r\n  "${URL_}" \\\r\n  -H "X-A: 1"\r\n`).request
    ).toMatchObject({
      method: 'PUT',
      url: URL_,
      headers: [{ key: 'X-A', value: '1' }],
    });
  });

  it('finds the command below other text', () => {
    expect(parseCurl(`Try this:\ncurl ${URL_}`).request.url).toBe(URL_);
  });

  it('finds the URL before, between and after options', () => {
    expect(request(`${URL_} -L`).url).toBe(URL_);
    expect(request(`-L ${URL_} -k`).url).toBe(URL_);
    expect(request(`-H 'A: b' ${URL_}`).url).toBe(URL_);
  });

  it('decodes query parameters and keeps repeated names in order', () => {
    const { query, url, urlDecoded } = request(
      `'${URL_}?q=a%20b&tag=1&tag=%ED%95%9C&empty=&flag#top'`
    );
    expect(query).toEqual([
      { key: 'q', value: 'a b', enabled: true },
      { key: 'tag', value: '1', enabled: true },
      { key: 'tag', value: '한', enabled: true },
      { key: 'empty', value: '', enabled: true },
      { key: 'flag', value: '', enabled: true },
    ]);
    expect(url).toContain('q=a%20b');
    expect(urlDecoded).toBe(`${URL_}?q=a b&tag=1&tag=한&empty=&flag#top`);
  });

  it('shows the raw URL when it cannot be decoded', () => {
    expect(request(`'${URL_}/%E0%A4%A'`).urlDecoded).toBe(`${URL_}/%E0%A4%A`);
  });

  it('accepts a host without scheme, with and without a query', () => {
    expect(request('-L localhost:3000/a')).toMatchObject({
      url: 'localhost:3000/a',
      query: [],
    });
    expect(request("'api.test/find?q=a%20b&flag' -L")).toMatchObject({
      url: 'api.test/find?q=a%20b&flag',
      query: [
        { key: 'q', value: 'a b' },
        { key: 'flag', value: '' },
      ],
    });
    expect(request('api.test').query).toEqual([]);
  });

  it('leaves the URL empty when there is none', () => {
    expect(request('-L').url).toBe('');
  });
});

describe('parseCurl: method', () => {
  it.each(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'])(
    'reads -X %s and --request in lower case',
    (method) => {
      expect(request(`-X ${method} ${URL_}`).method).toBe(method);
      expect(request(`--request ${method.toLowerCase()} ${URL_}`).method).toBe(
        method
      );
    }
  );

  it('keeps an explicit method when there is a body', () => {
    expect(request(`-X PATCH ${URL_} -d '{}'`).method).toBe('PATCH');
  });

  it.each(['-G', '--get'])('keeps GET for data sent with %s', (flag) => {
    expect(request(`${flag} ${URL_} -d a=1`).method).toBe('GET');
  });
});

describe('parseCurl: headers', () => {
  it('keeps repeated headers in order and splits on the first colon', () => {
    expect(
      request(
        `${URL_} -H 'X-Tag: a' --header "X-Tag: b" -H 'Referer: http://r.test:80/x' -H 'X-Empty:'`
      ).headers.map(({ key, value }) => [key, value])
    ).toEqual([
      ['X-Tag', 'a'],
      ['X-Tag', 'b'],
      ['Referer', 'http://r.test:80/x'],
      ['X-Empty', ''],
    ]);
  });

  it('marks credentials as sensitive whatever their case', () => {
    const { headers } = request(
      `${URL_} -H 'AUTHORIZATION: Bearer t' -H 'x-api-key: k' -H 'Accept: */*'`
    );
    expect(headers.map((header) => header.sensitive)).toEqual([
      true,
      true,
      false,
    ]);
  });

  it('ignores a header without a colon but not the options after it', () => {
    expect(request(`-H broken -L ${URL_}`)).toMatchObject({
      headers: [],
      options: { followRedirects: true },
      url: URL_,
    });
  });
});

describe('parseCurl: cookies', () => {
  it.each(['-b', '--cookie'])('reads cookies from %s', (flag) => {
    expect(request(`${URL_} ${flag} 'a=1; token=x=y==; ; flag'`).cookies).toEqual(
      {
        raw: 'a=1; token=x=y==; ; flag',
        source: 'cookie-flag',
        items: [
          { key: 'a', value: '1', sensitive: true },
          { key: 'token', value: 'x=y==', sensitive: true },
          { key: 'flag', value: '', sensitive: true },
        ],
      }
    );
  });

  it('reads cookies from a Cookie header', () => {
    const { cookies } = request(`${URL_} -H 'cookie: a=1; b=2'`);
    expect(cookies).toMatchObject({ raw: 'a=1; b=2', source: 'cookie-header' });
    expect(cookies!.items.map(({ key, value }) => [key, value])).toEqual([
      ['a', '1'],
      ['b', '2'],
    ]);
  });

  it.each([
    'cookies.txt',
    'jar.cookie',
    '/tmp/jar',
    './jar',
    '../jar',
    "'C:\\jar'",
  ])('warns about the cookie file %s', (file) => {
    const { request: parsed, warnings } = parseCurl(`curl ${URL_} -b ${file}`);
    expect(parsed.cookies).toBeUndefined();
    expect(warnings).toEqual([
      {
        code: 'UNSUPPORTED_COOKIE_FILE',
        message: expect.stringContaining(file.replaceAll("'", '')),
      },
    ]);
  });
});

describe('parseCurl: body', () => {
  it.each(['-d', '--data', '--data-raw', '--data-binary'])(
    'sends %s as a POST body',
    (flag) => {
      expect(request(`${URL_} ${flag} '[1, 2]'`)).toMatchObject({
        method: 'POST',
        body: { kind: 'json', text: '[1, 2]' },
      });
    }
  );

  it('splits form data into decoded pairs', () => {
    expect(request(`${URL_} -d 'name=%ED%95%9C&q=a%26b=c&flag'`).body).toEqual({
      kind: 'urlencoded',
      urlencodedItems: [
        { key: 'name', value: '한' },
        { key: 'q', value: 'a&b=c' },
        { key: 'flag', value: '' },
      ],
    });
  });

  it('lets the content type decide how the body is read', () => {
    const json = "-H 'Content-Type: application/json; charset=utf-8'";
    expect(request(`${URL_} ${json} -d 'a=1'`).body).toEqual({
      kind: 'json',
      text: 'a=1',
    });
    const form = "-H 'content-type: application/x-www-form-urlencoded'";
    expect(request(`${URL_} ${form} -d 'flag'`).body).toEqual({
      kind: 'urlencoded',
      urlencodedItems: [{ key: 'flag', value: '' }],
    });
    const plain = "-H 'content-type: text/plain'";
    expect(request(`${URL_} ${plain} -d 'hello'`).body?.kind).toBe('text');
  });

  it.each([
    ['plain text', 'hello world'],
    ['braces that are not JSON', '{hello}'],
    ['several lines', 'a=1\nb=2'],
  ])('treats %s as text', (_, text) => {
    expect(request(`${URL_} -d '${text}'`).body).toEqual({ kind: 'text', text });
  });

  it('reads --data-urlencode as form data', () => {
    expect(request(`${URL_} --data-urlencode 'q=hello world'`)).toMatchObject({
      method: 'POST',
      body: {
        kind: 'urlencoded',
        urlencodedItems: [{ key: 'q', value: 'hello world' }],
      },
    });
  });

  it('warns about a data file instead of sending its name', () => {
    const result = parseCurl(`curl ${URL_} --data-binary @body.json`);
    expect(result.request.body).toBeUndefined();
    expect(result.warnings).toEqual([
      {
        code: 'UNSUPPORTED_DATA_FILE',
        message: expect.stringContaining('@body.json'),
      },
    ]);
  });

  it('sends form fields and files with POST', () => {
    expect(request(`${URL_} -F 'a=1' --form 'f=@/tmp/x.png' -F broken`)).toMatchObject(
      { method: 'POST', url: URL_ }
    );
  });
});

describe('parseCurl: options', () => {
  it.each(['-L', '--location'])('follows redirects with %s', (flag) => {
    expect(request(`${flag} ${URL_}`).options.followRedirects).toBe(true);
  });

  it.each(['-k', '--insecure'])('flags insecure TLS with %s', (flag) => {
    expect(request(`${flag} ${URL_}`).options.insecureTLS).toBe(true);
    expect(codes(`${flag} ${URL_}`)).toEqual(['INSECURE_TLS']);
  });

  it.each(['-u', '--user'])('turns %s into a Basic header', (flag) => {
    const { headers, options } = request(`${flag} 'Aladdin:open sesame' ${URL_}`);
    expect(options.basicAuth).toEqual({
      user: 'Aladdin',
      password: 'open sesame',
    });
    // Example from RFC 7617
    expect(headers).toEqual([
      {
        key: 'Authorization',
        value: 'Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==',
        enabled: true,
        sensitive: true,
      },
    ]);
  });

  it('keeps colons that belong to the password', () => {
    expect(request(`-u me:a:b ${URL_}`).options.basicAuth).toEqual({
      user: 'me',
      password: 'a:b',
    });
  });

  it('adds no credentials when -u has no password', () => {
    expect(request(`-u me ${URL_}`)).toMatchObject({ headers: [], options: {} });
  });

  it.each(['-K', '--config'])('warns about a config file with %s', (flag) => {
    expect(codes(`${URL_} ${flag} my.conf`)).toEqual(['UNSUPPORTED_CONFIG_FILE']);
  });

  it.each(['$BASE/items', '`cat url`'])(
    'warns that %s is not expanded',
    (value) => {
      expect(codes(value)).toContain('SHELL_EXPANSION');
    }
  );

  it.each([
    '-X',
    '-H',
    '-b',
    '-d',
    '--data-urlencode',
    '-F',
    '-u',
    '-K',
  ])('ignores %s when its value is missing', (flag) => {
    expect(parseCurl(`curl ${URL_} ${flag}`)).toMatchObject({
      request: { method: 'GET', url: URL_, headers: [], options: {} },
      warnings: [],
    });
  });
});

describe('text helpers', () => {
  it('puts a command on one line', () => {
    expect(normalizeCurl(' curl \\\n  -L\n\thttps://a.test ')).toBe(
      'curl -L https://a.test'
    );
  });

  it('encodes and decodes text, and returns what it cannot convert', () => {
    expect(encodeUrl('a b&한')).toBe('a%20b%26%ED%95%9C');
    expect(encodeUrl('\ud800')).toBe('\ud800');
    expect(decodeUrl('a%20b%26%ED%95%9C')).toBe('a b&한');
    expect(decodeUrl('100%')).toBe('100%');
    expect(decodeCookie('a%3Db')).toBe('a=b');
    expect(decodeCookie('%zz')).toBe('%zz');
  });
});
