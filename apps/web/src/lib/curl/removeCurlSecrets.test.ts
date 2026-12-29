import { describe, expect, it } from 'vitest';
import { removeSecrets } from '../secrets';
import { parseCurl } from './parseCurl';
import { removeCurlSecrets } from './removeCurlSecrets';

const URL_ = 'https://a.dev/';
const run = (input: string) => {
  const { state, secrets } = removeSecrets((filter) =>
    removeCurlSecrets(input, filter)
  );
  return { command: state, found: secrets.map(({ name, kind }) => `${kind} ${name}`) };
};

describe('removeCurlSecrets', () => {
  it.each([
    [`-H 'Authorization: Bearer S3CR'`, `-H 'Authorization: '`, 'header Authorization'],
    [`-H "x-api-key:S3CR"`, `-H 'x-api-key:'`, 'header x-api-key'],
    [`-HCookie:\\ a=S3CR`, `'-HCookie: '`, 'header Cookie'],
    [`--proxy-header 'Proxy-Authorization: S3CR'`, `--proxy-header 'Proxy-Authorization: '`, 'header Proxy-Authorization'],
    [`-u me:S3CR`, `-u ':'`, 'credentials -u'],
    [`-sSume:S3CR`, `'-sSu:'`, 'credentials -u'],
    [`--user S3CR`, `--user ':'`, 'credentials -u'],
    [`--user=me:S3CR`, `'--user=:'`, 'credentials -u'],
    [`-U me:S3CR`, `-U ':'`, 'credentials --proxy-user'],
    [`-b 'sid=S3CR; theme=S3CR'`, `-b 'sid=; theme='`, 'cookie -b'],
    [`--oauth2-bearer S3CR`, `--oauth2-bearer ''`, 'option --oauth2-bearer'],
    [`-E me.pem:S3CR`, `-E 'me.pem:'`, 'option --cert'],
    [`-x http://me:S3CR@proxy:80`, `-x 'http://proxy:80'`, 'credentials URL'],
    [`-e 'https://b.dev/?token=S3CR'`, `-e 'https://b.dev/?token='`, 'parameter token'],
    [`-d 'a=1&password=S3CR'`, `-d 'a=1&password='`, 'body password'],
    [`--json '{"it":"it'\\''s","password":"S3CR"}'`, `--json '{"it":"it'\\''s","password":""}'`, 'body password'],
    [`--data-raw $'{"a":"\\u0021","token":"S3CR"}'`, `--data-raw '{"a":"!","token":""}'`, 'body token'],
    [`--data-raw $"token=S3CR"`, `--data-raw 'token='`, 'body token'],
    [`--data-urlencode 'password=S3CR&b=S3CR'`, `--data-urlencode 'password='`, 'body password'],
    [`-F 'a=1' -F password=S3CR`, `-F 'a=1' -F 'password='`, 'body password'],
    [`--url-query token=S3CR`, `--url-query 'token='`, 'parameter token'],
  ])('takes the value out of %s', (options, expected, found) => {
    const result = run(`curl -L ${options}  ${URL_}`);
    expect(result).toEqual({
      command: `curl -L ${expected}  ${URL_}`,
      found: [found],
    });
    expect(parseCurl(result.command).request.url).toBe(URL_);
  });

  it('empties credentials and parameters of the URL', () => {
    expect(run(`curl https://me:S3CR@a.dev/?a=1\\&api_key=S3CR#x`)).toEqual({
      command: `curl 'https://a.dev/?a=1&api_key=#x'`,
      found: ['credentials URL', 'parameter api_key'],
    });
  });

  // In two parts, so that scanners for leaked secrets do not report this file
  const KEY = `AIza${'SyA1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q'}`;
  it.each([
    [`curl 'https://a.dev/x?key=${KEY}'`, `curl 'https://a.dev/x?key='`, 'parameter key'],
    [`curl https://a.dev/${KEY}/x`, `curl 'https://a.dev//x'`, 'path token'],
    [`curl ${URL_} -H 'X-Custom: ${KEY}'`, `curl ${URL_} -H 'X-Custom: '`, 'header X-Custom'],
    [`curl ${URL_} -d '{"k":"${KEY}"}'`, `curl ${URL_} -d '{"k":""}'`, 'body k'],
    [`curl ${URL_} -d 'my ${KEY}'`, `curl ${URL_} -d 'my '`, 'body token'],
    [`curl ${URL_} -A 'me ${KEY}'`, `curl ${URL_} -A 'me '`, 'option token'],
    [`MAPS=${KEY} curl ${URL_}`, `'MAPS=' curl ${URL_}`, 'parameter MAPS'],
  ])('finds a well-known token under any name: %s', (command, expected, found) => {
    expect(run(command)).toEqual({ command: expected, found: [found] });
  });

  it('keeps the format and every other part of a long command', () => {
    const command = (token: string, sid: string) => `$ curl -X POST "${URL_}" \\
  -H 'Accept: */*' \\
  -H ${token} \\
  -b ${sid} \\
  -d '{"author":"it'\\''s"}' --compressed`;
    const { command: result } = run(command(`"Authorization: Bearer S3CR"`, 'sid=S3CR'));
    expect(result).toBe(command(`'Authorization: '`, `'sid='`));
    const { request } = parseCurl(result);
    expect(request.headers.map(({ key, value }) => [key, value])).toEqual([
      ['Accept', '*/*'],
      ['Authorization', ''],
    ]);
    expect(request.cookies!.items).toMatchObject([{ key: 'sid', value: '' }]);
    expect(request.body!.text).toBe(`{"author":"it's"}`);
  });

  it.each([
    `curl ${URL_} -H "Authorization: Bearer $TOKEN" -u "me:\${PASS}"`,
    `curl ${URL_} -H 'Author: me' -H @headers.txt -H 'X-Token;' -A 'x (token)'`,
    `curl ${URL_} -b cookies.txt -d @token.json -F 'token=@file' -E 'C:\\me.pem' -u ''`,
    `curl ${URL_} | jq -r .token > "it's"`,
    'not a command',
    '',
  ])('leaves %j as it is', (command) => {
    expect(run(command)).toEqual({ command, found: [] });
  });

  it('keeps other variables when a word changes', () => {
    const { command } = run(`curl "https://$HOST/?q=\\"a\\"&token=S3CR"`);
    expect(command).toBe(`curl "https://$HOST/?q=\\"a\\"&token="`);
    expect(parseCurl(command).warnings.map(({ code }) => code)).toEqual(['SHELL_EXPANSION']);
  });

  it.each([
    ['a second command', `curl ${URL_}; curl -- ${URL_} && curl -u me:S3CR ${URL_}`],
    ['a second request', `curl ${URL_} --next -H 'X-Token: S3CR' ${URL_}`],
    ['a comment', `curl ${URL_} \\\n  # -H 'X-Token: S3CR'\n`],
    ['a line before the command', `Don't share\nexport TOKEN=S3CR\ncurl ${URL_}`],
    ['a variable in front of it', `TOKEN=S3CR curl ${URL_}`],
    ['another program', `wget --header='X-Token: S3CR' ${URL_}`],
    ['a quote without its partner', `curl ${URL_} -H 'X-Token: S3CR`],
  ])('finds secrets in %s, which the parser does not read', (_, input) => {
    const { command, found } = run(input);
    expect(command).not.toContain('S3CR');
    expect(command).toContain(URL_);
    expect(found).toHaveLength(1);
  });

  it('writes commands for the Windows command prompt in their own format', () => {
    const windows = (token: string, data: string) =>
      `curl ^"${URL_}?a=1^&b=2^" ^\r\n  -H ^"X-Token: ${token}^" ^\r\n  --data-raw ^"${data}^"`;
    const { command, found } = run(
      windows(
        'S3CR',
        '^{^\\^"token^\\^":^\\^"S3CR^\\^",^\\^"b^\\^":^\\^"50^% \\\\^& more^\r\n\r\n^\\^"^}'
      )
    );
    expect(found).toEqual(['header X-Token', 'body token']);
    expect(command).toBe(
      windows('', '{\\^"token\\^":\\^"\\^",\\^"b\\^":\\^"50^% \\\\^& more^\n\n\\^"}')
    );
    const { request } = parseCurl(command);
    expect(request.url).toBe(`${URL_}?a=1&b=2`);
    expect(request.headers).toMatchObject([{ key: 'X-Token', value: '' }]);
    expect(request.body!.text).toBe('{"token":"","b":"50% \\& more\n"}');
  });
});
