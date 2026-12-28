import { describe, expect, it } from 'vitest';
import { parseCurl } from './parseCurl';

/** Expected values were checked against curl 8.14.1 and a local server. */
const URL_ = 'https://api.test/items';
const request = (args: string) => parseCurl(`curl ${args}`).request;
const codes = (args: string) =>
  parseCurl(`curl ${args}`).warnings.map((warning) => warning.code);
const headers = (args: string) =>
  request(args).headers.map(({ key, value }) => [key, value]);
const cookies = (args: string) =>
  request(args).cookies?.items.map(({ key, value }) => [key, value]);

describe('parseCurl: which argument is the URL', () => {
  it.each([
    `${URL_} -e https://ref.test/`,
    `${URL_} -d https://data.test/`,
    `${URL_} -H 'Accept: x' -o out.html -x http://proxy.test:8080`,
    `--proxy http://proxy.test --url ${URL_}`,
    `-sS --max-time 5 -w '%{http_code}' -- ${URL_}`,
    `${URL_} | jq -r .x -d y`,
    `${URL_} ; curl https://second.test -d y`,
    `${URL_} --next https://second.test -d y`,
    `${URL_}\ncurl https://second.test -d y`,
  ])('finds it in %j', (args) => {
    const parsed = request(args);
    expect(parsed.url).toBe(URL_);
    expect(parsed.body?.urlencodedItems?.[0].key).not.toBe('y');
  });

  it('reads an option value that looks like the end of the command', () => {
    expect(headers(`-A curl ${URL_}`)).toEqual([['User-Agent', 'curl']]);
  });

  it('takes no option value for a host without scheme', () => {
    expect(request("api.test/a -H 'Accept: x'").url).toBe('api.test/a');
    expect(request("-H 'Accept: x'").url).toBe('');
  });

  it.each([
    ['q=100%&r=a%20b', '100%', 'a b'],
    ['q=a+b&r=%zz%41', 'a b', '%zzA'],
  ])('reads the query %s without a scheme', (query, q, r) => {
    expect(request(`'api.test/?${query}#top'`).query).toEqual([
      { key: 'q', value: q, enabled: true },
      { key: 'r', value: r, enabled: true },
    ]);
  });
});

describe('parseCurl: short option forms', () => {
  it('reads values attached to the option', () => {
    expect(request(`-XPUT -H'X-A: b' -da=1 ${URL_}`)).toMatchObject({
      method: 'PUT',
      headers: [{ key: 'X-A', value: 'b' }],
      body: { urlencodedItems: [{ key: 'a', value: '1' }] },
    });
  });

  it('reads combined options', () => {
    const { warnings, request: parsed } = parseCurl(
      `curl -sLkXPOST -sSd a=1 ${URL_}`
    );
    expect(parsed).toMatchObject({
      method: 'POST',
      url: URL_,
      options: { followRedirects: true, insecureTLS: true },
      body: { urlencodedItems: [{ key: 'a', value: '1' }] },
    });
    expect(warnings.map(({ code }) => code)).toEqual(['INSECURE_TLS']);
  });

  it.each([
    ['curl.exe', `curl.exe ${URL_}`],
    ['a shell prompt', `$ curl ${URL_}`],
    ['cmd line continuation', `curl ^\r\n  "${URL_}"`],
  ])('accepts %s', (_, input) => {
    expect(parseCurl(input).request.url).toBe(URL_);
  });
});

describe('parseCurl: method', () => {
  it.each([
    [`-X GET ${URL_} -d a=1`, 'GET'],
    [`-I ${URL_}`, 'HEAD'],
    [`--head -G ${URL_} -d a=1`, 'HEAD'],
    [`-I -X OPTIONS ${URL_}`, 'OPTIONS'],
    [`-X PROPFIND ${URL_}`, 'PROPFIND'],
    [`-X M-SEARCH ${URL_}`, 'M-SEARCH'],
    [`-X '' ${URL_}`, 'GET'],
    [`${URL_} -d @body.txt`, 'POST'],
    [`${URL_} -d ''`, 'POST'],
  ])('reads %s as %s', (args, method) => {
    expect(request(args).method).toBe(method);
  });

  it('warns that API Tester cannot send a custom method', () => {
    expect(codes(`-X PROPFIND ${URL_}`)).toEqual(['UNSUPPORTED_METHOD']);
    expect(codes(`-X patch ${URL_}`)).toEqual([]);
  });

  it('keeps the body of a GET request', () => {
    expect(request(`-X GET ${URL_} -d '{"a":1}'`).body).toEqual({
      kind: 'json',
      text: '{"a":1}',
    });
  });
});

describe('parseCurl: data', () => {
  it('joins every data option with &', () => {
    expect(
      request(`${URL_} -d a=1 --data b=2 --data-ascii c=3 --data-urlencode 'd=x&y'`)
        .body
    ).toEqual({
      kind: 'urlencoded',
      urlencodedItems: [
        { key: 'a', value: '1' },
        { key: 'b', value: '2' },
        { key: 'c', value: '3' },
        { key: 'd', value: 'x&y' },
      ],
    });
  });

  it.each([
    ['a b&c', 'a b&c', ''],
    ['=x y', 'x y', ''],
    ['n=v w=+', 'n', 'v w=+'],
    ['a@b=(1)', 'a@b', '(1)'],
  ])('encodes --data-urlencode %j', (data, key, value) => {
    expect(
      request(`${URL_} --data-urlencode '${data}'`).body?.urlencodedItems
    ).toEqual([{ key, value }]);
  });

  it.each(['@file', 'name@file'])(
    'warns that --data-urlencode %s reads a file',
    (value) => {
      expect(codes(`${URL_} --data-urlencode ${value}`)).toEqual([
        'UNSUPPORTED_DATA_FILE',
      ]);
    }
  );

  it('sends --data-raw @me literally', () => {
    expect(codes(`${URL_} --data-raw '@me'`)).toEqual([]);
    expect(request(`${URL_} --data-raw '@me'`).body).toEqual({
      kind: 'text',
      text: '@me',
    });
  });

  it.each([
    ['a=100%&b=%41', '100%', 'A'],
    ['a=1+1&b=1%2B1', '1 1', '1+1'],
    ['a=%C7%D1&b=%ED%95%9C', '%C7%D1', '한'],
  ])('decodes the form data %s', (data, a, b) => {
    expect(request(`${URL_} -d '${data}'`).body?.urlencodedItems).toEqual([
      { key: 'a', value: a },
      { key: 'b', value: b },
    ]);
  });

  it.each([
    [`-G '${URL_}?x=1#f' -d a=1 --data-urlencode 'q=a b'`, '?x=1&a=1&q=a+b#f'],
    [`${URL_} -d a=1 --get`, '?a=1'],
    [`-G '${URL_}?' -d a=1`, '?a=1'],
    [`-G ${URL_} -d ''`, ''],
    [`-G ${URL_}`, ''],
  ])('moves the data of %s to the query', (args, suffix) => {
    const parsed = request(args);
    expect(parsed.url).toBe(URL_ + suffix);
    expect(parsed.body).toBeUndefined();
    expect(parsed.method).toBe('GET');
  });

  it('lists moved data as query parameters', () => {
    expect(request(`-G '${URL_}?x=1' --data-urlencode 'q=a b'`).query).toEqual([
      { key: 'x', value: '1', enabled: true },
      { key: 'q', value: 'a b', enabled: true },
    ]);
  });

  it('reads --json as JSON data with its headers', () => {
    const args = `${URL_} --json '{"a":' --json '1}'`;
    expect(request(args)).toMatchObject({
      method: 'POST',
      body: { kind: 'json', text: '{"a":1}' },
    });
    expect(headers(args)).toEqual([
      ['Content-Type', 'application/json'],
      ['Accept', 'application/json'],
    ]);
    expect(headers(`${args} -H 'accept: x'`)).toEqual([
      ['accept', 'x'],
      ['Content-Type', 'application/json'],
    ]);
  });

  it('warns when --json reads a file', () => {
    expect(codes(`${URL_} --json @body.json`)).toEqual(['UNSUPPORTED_DATA_FILE']);
  });
});

describe('parseCurl: forms', () => {
  it('lists fields and files', () => {
    expect(
      request(
        `${URL_} -F 'a=1;type=text/plain' -F 'b="x;y"' --form-string 'c=@x;type=k' -F 'f=@/tmp/x.png;type=image/png;filename=z.png' -F 'g=<note.txt' -F broken`
      ).body
    ).toEqual({
      kind: 'multipart',
      multipartItems: [
        { kind: 'field', key: 'a', value: '1' },
        { kind: 'field', key: 'b', value: 'x;y' },
        { kind: 'field', key: 'c', value: '@x;type=k' },
        {
          kind: 'file',
          key: 'f',
          path: '/tmp/x.png',
          filename: 'z.png',
          note: 'unsupported-file-path',
        },
        {
          kind: 'file',
          key: 'g',
          path: 'note.txt',
          note: 'unsupported-file-path',
        },
      ],
    });
  });

  it('reads a raw multipart body copied from a browser', () => {
    const body = [
      '------X',
      'Content-Disposition: form-data; name="note"',
      '',
      'two\r\nlines',
      '------X',
      'Content-Disposition: form-data; name="empty"',
      '',
      '',
      '------X',
      'Content-Disposition: form-data; name="f"; filename="a.png"',
      'Content-Type: image/png',
      '',
      '',
      '------X--',
      '',
    ].join('\r\n');
    const quoted = `$'${body.replaceAll('\r', '\\r').replaceAll('\n', '\\n')}'`;
    const type = "-H 'content-type: multipart/form-data; boundary=----X'";
    expect(request(`${URL_} ${type} --data-raw ${quoted}`).body).toEqual({
      kind: 'multipart',
      multipartItems: [
        { kind: 'field', key: 'note', value: 'two\r\nlines' },
        { kind: 'field', key: 'empty', value: '' },
        {
          kind: 'file',
          key: 'f',
          filename: 'a.png',
          path: 'a.png',
          note: 'unsupported-file-path',
        },
      ],
    });
  });

  it.each(['', '; boundary=other'])(
    'shows a multipart body it cannot split as text (%j)',
    (boundary) => {
      expect(
        request(
          `${URL_} -H 'Content-Type: multipart/form-data${boundary}' -d '--x'`
        ).body
      ).toEqual({ kind: 'text', text: '--x' });
    }
  );
});

describe('parseCurl: credentials and cookies', () => {
  it('encodes non-Latin credentials as UTF-8', () => {
    expect(headers(`-u 한:글 ${URL_}`)).toEqual([
      ['Authorization', 'Basic 7ZWcOuq4gA=='],
    ]);
  });

  it('lets a header win over the option for the same header', () => {
    expect(headers(`-u a:b -A me -H 'authorization: X' -H 'User-Agent: you' ${URL_}`)).toEqual(
      [
        ['authorization', 'X'],
        ['User-Agent', 'you'],
      ]
    );
  });

  it('turns -A and -e into headers', () => {
    expect(headers(`-A 'me/1' -e 'http://r.test/;auto' ${URL_}`)).toEqual([
      ['User-Agent', 'me/1'],
      ['Referer', 'http://r.test/'],
    ]);
    expect(headers(`-A '' ${URL_}`)).toEqual([]);
  });

  it('joins several -b options', () => {
    expect(cookies(`${URL_} -b a=1 -b 'b=2; c=3' -b ''`)).toEqual([
      ['a', '1'],
      ['b', '2'],
      ['c', '3'],
    ]);
    expect(request(`${URL_} -b a=1 -b b=2`).cookies).toMatchObject({
      raw: 'a=1; b=2',
      source: 'cookie-flag',
    });
  });

  it('ignores -b when there is a Cookie header, like curl', () => {
    const parsed = request(`${URL_} -b a=1 -H 'Cookie: c=3' -H 'cookie: d=4'`);
    expect(parsed.cookies).toMatchObject({
      raw: 'c=3; d=4',
      source: 'cookie-header',
    });
  });
});

describe('parseCurl: shell expansion', () => {
  it.each([
    `${URL_} -H "Authorization: Bearer $TOKEN"`,
    `${URL_} -H "X-Id: $(uuidgen)"`,
    `${URL_} -u "me:\${PASS}"`,
    `${URL_} -d "\`date\`"`,
    `"${URL_}/$ID"`,
  ])('warns about %s', (args) => {
    expect(codes(args)).toEqual(['SHELL_EXPANSION']);
  });

  it.each([
    `${URL_} -H 'X-A: $TOKEN'`,
    `${URL_} -d "\\$5"`,
    `'${URL_}?$filter=a'`,
    `${URL_} -d '\`x\`'`,
  ])('does not warn about %s', (args) => {
    expect(codes(args)).toEqual([]);
  });
});
