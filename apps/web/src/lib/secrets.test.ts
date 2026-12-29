import { describe, expect, it } from 'vitest';
import { isSecretName, removeSecrets, SecretFilter } from './secrets';

const run = (copy: (filter: SecretFilter) => string) => {
  const { state, secrets } = removeSecrets(copy);
  return [state, ...secrets.map(({ name, kind }) => `${kind} ${name}`)];
};
const url = (text: string) => run((filter) => filter.url(text));
const body = (text: string) => run((filter) => filter.body(text));

describe('isSecretName', () => {
  it.each([
    'Authorization',
    'PROXY-AUTHORIZATION',
    'Cookie',
    'Set-Cookie',
    'X-Api-Key',
    'x-api-key',
    'XAPIKey',
    'apikey',
    'Ocp-Apim-Subscription-Key',
    'X-Auth-Token',
    'X-Auth',
    'X-CSRF-TOKEN',
    'X-Amz-Security-Token',
    'OAuth2',
    'access_token',
    'accessToken',
    'accesstoken',
    'client_secret',
    'clientSecret',
    'Password',
    'new_password2',
    'user[password]',
    'passwd',
    'PHPSESSID',
    'session',
    'sessionId',
    'connect.sid',
    'private_key',
    'jwt',
  ])('takes %s for a secret', (name) => {
    expect(isSecretName(name)).toBe(true);
  });

  it.each([
    'Author',
    'X-Author-Name',
    ':authority',
    'authored_by',
    'Accept',
    'Content-Type',
    'Sec-Fetch-Mode',
    'Sec-WebSocket-Key',
    'Access-Control-Request-Headers',
    'Idempotency-Key',
    'key',
    'keyword',
    'monkey',
    'secretary',
    'tokenizer',
    'max_tokens',
    'maxTokens',
    'token_type',
    'token_expires_at',
    'X-Session-Timeout',
    'auth_url',
    'cookie_consent',
    'AccountSid',
    'passenger',
    'compass',
    '',
  ])('takes %j for harmless', (name) => {
    expect(isSecretName(name)).toBe(false);
  });

  it('takes a signature for a secret only in a URL', () => {
    expect(isSecretName('X-Amz-Signature', 'parameter')).toBe(true);
    expect(isSecretName('sig', 'parameter')).toBe(true);
    expect(isSecretName('X-Hub-Signature', 'header')).toBe(false);
    expect(isSecretName('design', 'parameter')).toBe(false);
  });
});

describe('rows', () => {
  it('empties the values and keeps names, other rows and the original', () => {
    const rows = [
      { key: ' authorization ', value: 'Bearer abc', enabled: true },
      { key: 'Author', value: 'Mina', enabled: true },
      { key: 'Referer', value: 'https://a.dev/?token=abc&b=2', enabled: true },
    ];
    const before = structuredClone(rows);
    expect(removeSecrets((filter) => filter.pairs(rows, 'header'))).toEqual({
      state: [
        { key: ' authorization ', value: '', enabled: true },
        { key: 'Author', value: 'Mina', enabled: true },
        { key: 'Referer', value: 'https://a.dev/?token=&b=2', enabled: true },
      ],
      secrets: [
        { name: 'authorization', kind: 'header' },
        { name: 'token', kind: 'parameter' },
      ],
    });
    expect(rows).toEqual(before);
  });

  it.each(['', '  ', 'Bearer ', '{{token}}', 'Bearer {{ token }}', '<your cookies>'])(
    'does not report %j, which stands for a value',
    (value) => {
      expect(run((filter) => filter.pair('Cookie', value, 'header'))).toEqual([value]);
    }
  );

  it('reads $TOKEN as a variable only in shell commands', () => {
    const pair = (value: string, hasShellVariables: boolean) =>
      run((filter) => {
        filter.hasShellVariables = hasShellVariables;
        return filter.pair('X-Token', value, 'header');
      });
    expect(pair('$TOKEN', false)).toEqual(['', 'header X-Token']);
    expect(pair('Bearer ${TOKEN}', true)).toEqual(['Bearer ${TOKEN}']);
    expect(pair('abc$TOKEN', true)).toEqual(['', 'header X-Token']);
  });

  it('names a secret once', () => {
    const { secrets } = removeSecrets((filter) =>
      ['a', 'b'].map((value) => filter.pair('token', value, 'parameter'))
    );
    expect(secrets).toEqual([{ name: 'token', kind: 'parameter' }]);
  });
});

describe('url', () => {
  it.each([
    ['https://me:pw@a.dev/x', 'https://a.dev/x'],
    ['https://me:p@w@a.dev/x', 'https://a.dev/x'],
    ['https://ghp_abc@a.dev', 'https://a.dev'],
    ['https://key:@a.dev', 'https://a.dev'],
    ['me:pw@a.dev:80/x', 'a.dev:80/x'],
  ])('removes the credentials of %s', (text, expected) => {
    expect(url(text)).toEqual([expected, 'credentials URL']);
  });

  it.each([
    [
      'https://a.dev/x?a=%20b&access_token=abc%2B&c=1+2#top',
      'https://a.dev/x?a=%20b&access_token=&c=1+2#top',
      'access_token',
    ],
    ['/x?api%5Fkey=abc', '/x?api%5Fkey=', 'api_key'],
    ['https://a.dev/#id_token=abc&state=1', 'https://a.dev/#id_token=&state=1', 'id_token'],
    [
      'https://a.dev/?next=https%3A%2F%2Fb.dev%2F%3Ftoken%3Dabc',
      'https://a.dev/?next=https%3A%2F%2Fb.dev%2F%3Ftoken%3D',
      'token',
    ],
  ])('empties the parameter in %s', (text, expected, name) => {
    expect(url(text)).toEqual([expected, `parameter ${name}`]);
  });

  it.each([
    'https://a.dev/users/@me?author=me&page=2',
    'https://a.dev/x?mail=me@b.dev',
    'https://a.dev/?q=100%&next=https%3a%2f%2fb.dev',
    'me@a.dev',
    '/users/a:b@c',
    '',
  ])('leaves %j as it is', (text) => {
    expect(url(text)).toEqual([text]);
  });
});

describe('body', () => {
  it('empties JSON fields without changing format, order or numbers', () => {
    const text = `{
  "id": 12345678901234567890, "password" : "a\\"b,}",
  "nested": {"apiKey":"k", "pin": 1.10, "list": ["token", {"token": 42}]},
  "max_tokens": 100, "token": null, "url": "postgres://me:pw@db/x"
}`;
    expect(body(text)).toEqual([
      `{
  "id": 12345678901234567890, "password" : "",
  "nested": {"apiKey":"", "pin": 1.10, "list": ["token", {"token": ""}]},
  "max_tokens": 100, "token": null, "url": "postgres://db/x"
}`,
      'body password',
      'body apiKey',
      'body token',
      'credentials URL',
    ]);
  });

  it('does not mistake the text of a value for a field', () => {
    const text = '{"note":"say \\"token\\":\\"abc\\"","a\\"password":"x"}';
    // The second name really contains the word
    expect(body(text)).toEqual([
      '{"note":"say \\"token\\":\\"abc\\"","a\\"password":""}',
      'body a"password',
    ]);
  });

  it('reads JSON that is not finished', () => {
    expect(body('{"password":"a\nb", "\\x token":"c",')).toEqual([
      '{"password":"", "\\x token":"",',
      'body password',
      'body \\x token',
    ]);
  });

  it('finds secrets in JSON inside JSON', () => {
    const inner = JSON.stringify({ token: 'abc', a: 1 });
    expect(body(JSON.stringify({ inner, list: ['https://a.dev/?token=abc'] }))).toEqual([
      JSON.stringify({
        inner: '{"token":"","a":1}',
        list: ['https://a.dev/?token='],
      }),
      'body token',
      'parameter token',
    ]);
  });

  it.each([
    ['user=me&password=a%20b&x=1', 'user=me&password=&x=1'],
    ['a=1\nexport password=x y\nb=2', 'a=1\nexport password=\nb=2'],
  ])('empties the form field in %j', (text, expected) => {
    expect(body(text)).toEqual([expected, 'body password']);
  });

  it('empties a field of a multipart body', () => {
    const part = (name: string, value: string) =>
      `--X\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`;
    expect(body(`${part('a', '1')}${part('password', 'x\r\ny')}--X--`)).toEqual([
      `${part('a', '1')}${part('password', '')}--X--`,
      'body password',
    ]);
  });

  it.each([
    'The password = abc is in this sentence',
    '<user password="abc"/>',
    '{"author":"Mina","token_type":"bearer"}',
    'query { token }',
  ])('leaves %j as it is, because it is harmless or not certain', (text) => {
    expect(body(text)).toEqual([text]);
  });
});
