import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyJwtSignature } from '@/lib/jwtUtils';
import { buildToolStateKey } from '@/lib/storageKeys';
import { readStoredTool } from '@/test/leavePage';
import { renderApp } from '@/test/renderApp';
import { jwtDecoderTool } from '.';

// Verifies for real unless a test replaces it
vi.mock('@/lib/jwtUtils', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/jwtUtils')>();
  return { ...original, verifyJwtSignature: vi.fn(original.verifyJwtSignature) };
});
afterEach(() => void vi.mocked(verifyJwtSignature).mockReset());

vi.mock('@uiw/react-codemirror', () => ({
  default: (props: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    editable?: boolean;
  }) => (
    <textarea
      value={props.value}
      placeholder={props.placeholder}
      readOnly={props.editable === false}
      onChange={(event) => props.onChange(event.target.value)}
    />
  ),
}));

function seed(state: object) {
  localStorage.setItem(
    buildToolStateKey('jwt-decoder'),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

const SECRET = 'your-256-bit-secret';

// HS256 is the well known jwt.io example; the others were made with Python's hmac module
const SIGNED: [string, string][] = [
  ['HS256', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'],
  ['HS384', 'eyJhbGciOiJIUzM4NCIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.RGFdh_VuEuURSubru7xP4rbaA4boUyueI7rEm75l1cNdE9gQ7H6mx2DYpauBjX5S'],
  ['HS512', 'eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.pazba9Pj009HgANP4pTCQAHpXNU7pVbjIGff_plktSzsa9rXTGzFngaawzXGEO6Q0Hx5dtGi-dMDlIadV81o3Q'],
];

// RFC 7515 appendix A.1: the JSON contains line breaks, exp is 1300819380
const RFC7515_A1 = 'eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';

function open(token: string, verifyKey = '') {
  seed({ token, verifyKey });
  return renderApp(<jwtDecoderTool.Component />);
}
const pageText = () => document.body.textContent!;
const localTime = (seconds: number, locale = 'en-US') =>
  new Date(seconds * 1000).toLocaleString(locale);

describe('decoding', () => {
  it('decodes the RFC 7515 example token', () => {
    open(RFC7515_A1);
    expect(screen.getByText('"joe"')).toBeTruthy();
    expect(screen.getByText('1300819380')).toBeTruthy();
    expect(pageText()).toContain('http://example.com/is_root');
    expect(screen.getByText('"HS256"')).toBeTruthy();
    expect(
      screen.getByText('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')
    ).toBeTruthy();
  });

  it('decodes UTF-8 text', () => {
    open('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJuYW1lIjoi7ZmN6ri464-ZIPCfmIAifQ.1excb6dT3r1iBLvNnEf0ABGSQVfEJFGmsE2w2bp-TJM');
    expect(screen.getByText('"홍길동 😀"')).toBeTruthy();
  });

  it('accepts a token pasted with surrounding white space', () => {
    renderApp(<jwtDecoderTool.Component />);
    fireEvent.change(screen.getByPlaceholderText(/^Paste JWT token/), {
      target: { value: `  ${SIGNED[0][1]}\n` },
    });
    expect(screen.getByText('"John Doe"')).toBeTruthy();
  });

  it.each([
    ['two parts', 'a.b', /^Invalid JWT format/],
    ['a header that is not JSON', 'bm90IGpzb24.eyJhIjoxfQ.x', /^Failed to decode JWT header/],
    ['a payload that is not Base64URL', 'eyJhbGciOiJub25lIn0.***.x', /^Failed to decode JWT payload/],
  ])('explains the problem with %s', (_name, token, message) => {
    open(token);
    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.queryByText('Validation Status')).toBeNull();
  });

  it('copies header, payload and signature', async () => {
    const { user } = open(SIGNED[0][1]);
    const [header, payload, signature] = ['Header', 'Payload', 'Signature'].map(
      (part) => screen.getByRole('button', { name: `Copy ${part}` })
    );
    await user.click(header);
    expect(JSON.parse(await navigator.clipboard.readText())).toEqual({
      alg: 'HS256',
      typ: 'JWT',
    });
    await user.click(payload);
    expect(JSON.parse(await navigator.clipboard.readText())).toEqual({
      sub: '1234567890',
      name: 'John Doe',
      iat: 1516239022,
    });
    await user.click(signature);
    expect(await navigator.clipboard.readText()).toBe(
      SIGNED[0][1].split('.')[2]
    );
  });

  it('forgets the token and the key on reset', async () => {
    const { user } = open(SIGNED[0][1], SECRET);
    await user.click(screen.getByTitle('Reset Tool'));
    expect(screen.queryByText('Validation Status')).toBeNull();
    expect(
      readStoredTool('jwt-decoder').state
    ).toEqual({ token: '' });
    fireEvent.change(screen.getByPlaceholderText(/^Paste JWT token/), {
      target: { value: SIGNED[0][1] },
    });
    expect(
      screen.getByPlaceholderText<HTMLTextAreaElement>(/^Enter HMAC secret key/)
        .value
    ).toBe('');
  });

  it('shows the parts as they are in the token, named in the language of the page', () => {
    seed({ token: SIGNED[0][1] });
    renderApp(<jwtDecoderTool.Component />, '/ko-KR/jwt-decoder/');
    const [header, payload] = SIGNED[0][1].split('.');
    expect(screen.getByText(`원본: ${header}`)).toBeTruthy();
    expect(screen.getByText(`원본: ${payload}`)).toBeTruthy();
  });

  it('warns before sharing a token', async () => {
    const { user } = open(SIGNED[0][1]);
    await user.click(screen.getByTitle('Share State'));
    expect(screen.getByText('Sensitive Data Warning')).toBeTruthy();
  });
});

const encode = (value: string) =>
  btoa(value).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const unsigned = (header: string, payload: string) =>
  `${encode(header)}.${encode(payload)}.`;

describe('parts that are not objects', () => {
  it.each(['null', '[]', '"text"', '5', 'true'])('explains a header of %s', (header) => {
    open(unsigned(header, '{"a":1}'));
    expect(screen.getByText('The JWT header must be a JSON object.')).toBeTruthy();
    expect(screen.queryByText('Validation Status')).toBeNull();
  });

  it.each(['null', '[1]', '"text"', '5', 'true'])('explains a payload of %s', (payload) => {
    open(unsigned('{"alg":"none"}', payload));
    expect(screen.getByText('The JWT payload must be a JSON object.')).toBeTruthy();
    expect(screen.queryByText('Validation Status')).toBeNull();
  });
});

describe('time claims', () => {
  const at = (seconds: number) =>
    vi.useFakeTimers({ toFake: ['Date'], now: seconds * 1000 });

  it('accepts a token before its expiry time', () => {
    at(1300819379);
    open(RFC7515_A1);
    expect(screen.getByText('Valid')).toBeTruthy();
    expect(screen.getByText('Token is valid (not expired)')).toBeTruthy();
  });

  it('rejects a token after its expiry time and says when it expired', () => {
    at(1300819381);
    open(RFC7515_A1);
    expect(screen.getByText('Invalid')).toBeTruthy();
    expect(pageText()).toContain('Token has expired');
    expect(pageText()).toContain(localTime(1300819380));
  });

  it('checks a new token against the current time', () => {
    at(1300819379);
    open(RFC7515_A1);
    expect(screen.getByText('Valid')).toBeTruthy();
    vi.setSystemTime(1300819381 * 1000);
    const input = screen.getByPlaceholderText(/^Paste JWT token/);
    fireEvent.change(input, {
      target: { value: unsigned('{"alg":"none"}', '{"exp":1300819380}') },
    });
    expect(screen.getByText('Invalid')).toBeTruthy();
    fireEvent.change(input, {
      target: { value: unsigned('{"alg":"none"}', '{"exp":1300819382}') },
    });
    expect(screen.getByText('Valid')).toBeTruthy();
  });

  it('rejects a token at its expiry time, as RFC 7519 asks', () => {
    at(1300819380);
    open(RFC7515_A1);
    expect(screen.getByText('Invalid')).toBeTruthy();
    expect(pageText()).toContain('Token has expired');
  });

  it.each([
    ['en-US', 'Expired at #', 'Valid from #', 'Issued at: #'],
    ['ko-KR', '#에 만료됨', '#부터 유효', '발급 시간: #'],
    ['ja-JP', '#に期限切れ', '#から有効', '発行時刻: #'],
    ['zh-CN', '过期于#', '生效于#', '签发时间：#'],
    ['es-ES', 'Expiró el #', 'Válido desde #', 'Emitido: #'],
  ])('puts the times into the %s sentences', (locale, expired, from, issued) => {
    at(1500000000);
    seed({
      token: unsigned(
        '{"alg":"none"}',
        '{"exp":1400000000,"nbf":1600000000,"iat":1300000000}'
      ),
    });
    renderApp(<jwtDecoderTool.Component />, `/${locale}/jwt-decoder/`);
    const line = (text: string, seconds: number) =>
      text.replace('#', localTime(seconds, locale));
    expect(screen.getByText(`(${line(expired, 1400000000)})`)).toBeTruthy();
    expect(screen.getByText(`(${line(from, 1600000000)})`)).toBeTruthy();
    expect(screen.getByText(line(issued, 1300000000))).toBeTruthy();
    expect(pageText()).not.toContain('{time}');
  });

  it('shows the time 0 as a date', () => {
    open(unsigned('{"alg":"none"}', '{"exp":0,"iat":0}'));
    expect(screen.getByText(`(Expired at ${localTime(0)})`)).toBeTruthy();
    expect(screen.getByText(`Issued at: ${localTime(0)}`)).toBeTruthy();
  });

  it('rejects a token before its nbf time', () => {
    at(1799999999);
    open('eyJhbGciOiJub25lIn0.eyJuYmYiOjE4MDAwMDAwMDB9.');
    expect(screen.getByText('Invalid')).toBeTruthy();
    expect(pageText()).toContain('Token is not yet valid');
    expect(pageText()).toContain(localTime(1800000000));
  });

  it('accepts a token from its nbf time on', () => {
    at(1800000000);
    open('eyJhbGciOiJub25lIn0.eyJuYmYiOjE4MDAwMDAwMDB9.');
    expect(screen.getByText('Valid')).toBeTruthy();
  });

  it('shows when the token was issued', () => {
    open(SIGNED[0][1]);
    expect(pageText()).toContain(localTime(1516239022));
  });
});

describe('signature verification', () => {
  it.each(SIGNED)('verifies %s with the right secret only', async (_alg, token) => {
    open(token);
    expect(screen.getByText('Not verified')).toBeTruthy();
    const key = screen.getByPlaceholderText(/^Enter HMAC secret key/);
    fireEvent.change(key, { target: { value: SECRET } });
    expect(await screen.findByText('Verified')).toBeTruthy();
    expect(screen.getByText('Signature is valid.')).toBeTruthy();

    fireEvent.change(key, { target: { value: 'wrong' } });
    expect(await screen.findByText('Verification failed')).toBeTruthy();
    expect(screen.queryByText('Verified')).toBeNull();

    fireEvent.change(key, { target: { value: '' } });
    await waitFor(() => expect(screen.getByText('Not verified')).toBeTruthy());
  });

  it.each([
    ['before', '  \n', ''],
    ['after', '', ' \n'],
  ])('verifies a token with white space %s it', async (_name, before, after) => {
    open(`${before}${SIGNED[0][1]}${after}`, SECRET);
    expect(await screen.findByText('Verified')).toBeTruthy();
  });

  it('forgets the result when the token is removed', async () => {
    open(SIGNED[0][1], SECRET);
    expect(await screen.findByText('Verified')).toBeTruthy();
    const input = screen.getByPlaceholderText(/^Paste JWT token/);
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.change(input, { target: { value: SIGNED[1][1] } });
    expect(screen.getByText('Not verified')).toBeTruthy();
    expect(await screen.findByText('Verified')).toBeTruthy();
  });

  describe('while an earlier verification is still running', () => {
    /** Verifications end when the test says so, in any order */
    function holdVerifications() {
      const pending: { args: string[]; end: (result: boolean | Error) => Promise<void> }[] = [];
      vi.mocked(verifyJwtSignature).mockImplementation(
        (...args) =>
          new Promise((resolve, reject) => {
            pending.push({
              args,
              end: (result) =>
                act(async () => (result instanceof Error ? reject(result) : resolve(result))),
            });
          })
      );
      return pending;
    }
    const [[, first], [, second]] = SIGNED;
    const change = (placeholder: RegExp, value: string) =>
      fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
    const changes = {
      token: () => change(/^Paste JWT token/, second),
      key: () => change(/^Enter HMAC secret key/, 'other'),
    };

    it.each(['token', 'key'] as const)(
      'shows only the result for the new %s',
      async (changed) => {
        const pending = holdVerifications();
        open(first, SECRET);
        changes[changed]();
        expect(pending.map(({ args }) => args.slice(0, 2))).toEqual([
          [first, SECRET],
          changed === 'token' ? [second, SECRET] : [first, 'other'],
        ]);

        await pending[0].end(true);
        expect(screen.getByText('Not verified')).toBeTruthy();
        await pending[1].end(false);
        expect(screen.getByText('Verification failed')).toBeTruthy();
      }
    );

    it.each([
      ['result', true],
      ['error', new Error('late')],
    ])('keeps the new result when the earlier %s follows', async (_name, late) => {
      const pending = holdVerifications();
      open(first, SECRET);
      changes.key();
      await pending[1].end(false);
      await pending[0].end(late);
      expect(screen.getByText('Verification failed')).toBeTruthy();
      expect(screen.queryByText(/late/)).toBeNull();
    });

    it.each(['token', 'key'] as const)(
      'drops the finished result as soon as the %s changes',
      async (changed) => {
        const pending = holdVerifications();
        open(first, SECRET);
        await pending[0].end(true);
        expect(screen.getByText('Verified')).toBeTruthy();
        changes[changed]();
        expect(screen.getByText('Not verified')).toBeTruthy();
        expect(screen.queryByText('Signature is valid.')).toBeNull();
        expect(screen.queryByText('Enter a key above to verify the signature')).toBeNull();
      }
    );
  });

  it('detects a changed payload', async () => {
    const [header, , signature] = SIGNED[0][1].split('.');
    open(`${header}.eyJzdWIiOiJhZG1pbiJ9.${signature}`, SECRET);
    expect(await screen.findByText('Verification failed')).toBeTruthy();
    expect(screen.getByText(/^Signature verification failed\./)).toBeTruthy();
  });

  it('says that a key is needed to check the signature', () => {
    open(SIGNED[0][1]);
    expect(screen.getByText('Enter a key above to verify the signature')).toBeTruthy();
    expect(
      screen.getByText(/^Note: Decoding does not check the signature\. Enter a key/)
    ).toBeTruthy();
  });

  it('names an algorithm it does not support', async () => {
    open(`${encode('{"alg":"EdDSA"}')}.eyJhIjoxfQ.AAAA`, 'key');
    expect(
      await screen.findByText(/Unsupported algorithm: EdDSA/)
    ).toBeTruthy();
    expect(screen.getByText('Verification failed')).toBeTruthy();
  });

  it.each([
    'RS256', 'RS384', 'RS512',
    'PS256', 'PS384', 'PS512',
    'ES256', 'ES384', 'ES512',
  ])('asks for a public key for %s and reports an unusable one', async (alg) => {
    open(`${encode(JSON.stringify({ alg }))}.eyJhIjoxfQ.AAAA`);
    const key = screen.getByPlaceholderText<HTMLTextAreaElement>(/^Enter public key/);
    expect(key.placeholder).toContain(alg);
    fireEvent.change(key, { target: { value: '***' } });
    expect(await screen.findByText(/^Error:/)).toBeTruthy();
    expect(screen.getByText('Verification failed')).toBeTruthy();
  });

  it('asks for a key in general terms for other algorithms', () => {
    open('eyJhbGciOiJub25lIn0.eyJuYmYiOjE4MDAwMDAwMDB9.');
    expect(screen.getByPlaceholderText('Enter verification key')).toBeTruthy();
  });
});
