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

/** Put together here, so that scanners for leaked secrets do not report this file */
const chars = (length: number) => 'aB3dE5gH7jK9'.repeat(20).slice(0, length);
const JWT = `eyJ${'hbGciOiJIUzI1NiJ9'}.${'eyJzdWIiOiIxIn0'}.${chars(43)}`;
const GOOGLE = `AIza${'Sy-_'}${chars(31)}`;
const PEM = ['BEGIN', 'END']
  .map((word) => `-----${word} RSA PRIVATE KEY-----`)
  .join(`\n${chars(64)}\n${chars(20)}==\n`);

describe('tokens of a well-known format', () => {
  it.each([
    ['JWT', JWT],
    ...['ghp', 'gho', 'ghu', 'ghs', 'ghr'].map((type) => [type, `${type}_${chars(36)}`]),
    ['fine-grained GitHub', `github_pat_${chars(22)}_${chars(59)}`],
    ['Google', GOOGLE],
    ['OpenAI', `sk-${chars(48)}`],
    ['OpenAI project', `sk-proj-${chars(60)}-${chars(60)}_a`],
    ['Anthropic', `sk-ant-api03-${chars(80)}-${chars(6)}-${chars(6)}`],
    ['Slack bot', `xoxb-${'1234567890'}-${'1234567890'}-${chars(24)}`],
    ['Slack user', `xoxp-${'1234567890'}-${chars(24)}`],
    ['AWS', `AKIA${'ABCDEFGH23456789'}`],
    ['AWS session', `ASIA${'ABCDEFGH23456789'}`],
    ['Stripe', `sk_${'live'}_${chars(24)}`],
    ['restricted Stripe', `rk_${'live'}_${chars(99)}`],
    ['PEM', PEM],
    ['PKCS 8', PEM.replaceAll('RSA ', '')],
  ])('finds %s under any name', (_, token) => {
    const pair = (value: string) => run((filter) => filter.pair('x', value, 'header'));
    expect(pair(token)).toEqual(['', 'header x']);
    expect(pair(`Token "${token}", a`)).toEqual(['Token "", a', 'header x']);
    expect(body(JSON.stringify({ a: 1, x: token }))).toEqual(['{"a":1,"x":""}', 'body x']);
    expect(url(`/?x=${encodeURIComponent(token)}&a=1`)).toEqual(['/?x=&a=1', 'parameter x']);
  });

  it.each([
    ['short JWT', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc'],
    ['JWT without signature', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0'],
    ['short GitHub token', `ghp_${chars(35)}`],
    ['unknown GitHub prefix', `ghx_${chars(36)}`],
    ['short fine-grained token', `github_pat_${chars(81)}`],
    ['short Google key', `AIza${chars(34)}`],
    ['long Google key', `AIza${chars(36)}`],
    ['prefix inside a word', `xAIza${chars(35)}`],
    ['short sk-', `sk-${chars(31)}`],
    ['CSS class', 'sk-button-primary-large-variant-2-container'],
    ['words after sk-', 'sk-this_is_only_a_very_long_name_without_digits'],
    ['word that ends with sk-', `task-${chars(48)}`],
    ['short Slack token', 'xoxb-1234567890'],
    ['Slack prefix with words', 'xoxo-with-love-from-all-of-us'],
    ['short AWS key', `AKIA${'ABCDEFGH2345678'}`],
    ['long AWS key', `AKIA${'ABCDEFGH234567890'}`],
    ['AWS key in lower case', 'akiaabcdefgh23456789'],
    ['Stripe test key', `sk_${'test'}_${chars(24)}`],
    ['short Stripe key', `sk_${'live'}_${chars(23)}`],
    ['public key', PEM.replaceAll('RSA PRIVATE', 'PUBLIC')],
    ['UUID', '6f1c1c0e-3f0b-4a53-9a63-0a5d3b0f2f11'],
    ['hash', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
  ])('does not take a %s for one', (_, text) => {
    expect(run((filter) => filter.pair('x', text, 'header'))).toEqual([text]);
    expect(url(`https://a.dev/${text}`)).toEqual([`https://a.dev/${text}`]);
    expect(body(text)).toEqual([text]);
  });

  it('finds them in the path of a URL', () => {
    expect(url(`https://a.dev/hooks/${JWT}/x?a=1`)).toEqual([
      'https://a.dev/hooks//x?a=1',
      'path token',
    ]);
  });

  it('finds them in every format of a body', () => {
    expect(body(`Hello ${GOOGLE}.`)).toEqual(['Hello .', 'body token']);
    expect(body(JSON.stringify(['a', `b\n${GOOGLE}`]))).toEqual(['["a","b\\n"]', 'body token']);
    expect(body(`a=1&key=${GOOGLE}`)).toEqual(['a=1&key=', 'body key']);
    expect(body(`cmd=run it ${GOOGLE}`)).toEqual(['cmd=run it ', 'body cmd']);
  });

  it.each(['pem', 'private_key'])('removes all lines of a PEM key in the field %s', (name) => {
    expect(body(`A=1\n${name}="${PEM}"\nB=2`)[0]).not.toContain(chars(20));
    expect(body(`A=1\n${name}=${PEM}\nB=2`)).toEqual([`A=1\n${name}=\nB=2`, `body ${name}`]);
    const part = (value: string) => `--X\nContent-Disposition: form-data; name="${name}"\n\n${value}\n--X--`;
    expect(body(part(PEM))).toEqual([part(''), `body ${name}`]);
  });

  it('does not show a token that stands in the place of a name', () => {
    const { secrets } = removeSecrets((filter) =>
      filter.pair(`${GOOGLE} token`, 'abc', 'header')
    );
    expect(secrets).toEqual([{ name: '… token', kind: 'header' }]);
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
