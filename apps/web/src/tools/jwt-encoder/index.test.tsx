/// <reference types="node" />
import { createHmac } from 'node:crypto';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { buildToolStateKey } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { jwtEncoderTool } from '.';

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
    buildToolStateKey('jwt-encoder'),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

const SECRET = 'your-256-bit-secret';
const PAYLOAD = '{"sub":"1234567890","name":"John Doe","iat":1516239022}';

// HS256 is the well known jwt.io example; the others were made with Python's hmac module
const SIGNED: [string, string][] = [
  ['HS256', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'],
  ['HS384', 'eyJhbGciOiJIUzM4NCIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.RGFdh_VuEuURSubru7xP4rbaA4boUyueI7rEm75l1cNdE9gQ7H6mx2DYpauBjX5S'],
  ['HS512', 'eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.pazba9Pj009HgANP4pTCQAHpXNU7pVbjIGff_plktSzsa9rXTGzFngaawzXGEO6Q0Hx5dtGi-dMDlIadV81o3Q'],
];

const token = () => {
  const label = screen.queryByText('Encoded JWT Token');
  return (
    label?.parentElement!.parentElement!.querySelector('textarea')!.value ?? null
  );
};
const header = () =>
  screen.getByPlaceholderText<HTMLTextAreaElement>('{"alg":"HS256","typ":"JWT"}');
const payload = () =>
  screen.getByPlaceholderText<HTMLTextAreaElement>(/^\{"sub"/);
const secret = () => screen.getByPlaceholderText('Enter secret key for signing');

describe('JWT encoder', () => {
  it.each(SIGNED)('signs with %s', async (algorithm, expected) => {
    seed({
      headerJson: JSON.stringify({ alg: algorithm, typ: 'JWT' }),
      payloadJson: PAYLOAD,
      algorithm,
      secretKey: SECRET,
    });
    renderApp(<jwtEncoderTool.Component />);
    await waitFor(() => expect(token()).toBe(expected));
  });

  it('signs the UTF-8 bytes of the payload and the key', async () => {
    seed({
      headerJson: '{"alg":"HS256","typ":"JWT"}',
      payloadJson: '{"name":"홍길동 😀"}',
      algorithm: 'HS256',
      secretKey: '비밀키',
    });
    renderApp(<jwtEncoderTool.Component />);
    await waitFor(() => expect(token()).toBe('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJuYW1lIjoi7ZmN6ri464-ZIPCfmIAifQ.1excb6dT3r1iBLvNnEf0ABGSQVfEJFGmsE2w2bp-TJM'));
  });

  it('writes an unsecured token like RFC 7515 appendix A.5', () => {
    seed({
      headerJson: '{"alg":"none"}',
      payloadJson: '{ "iss": "joe" }',
      algorithm: 'none',
    });
    renderApp(<jwtEncoderTool.Component />);
    expect(token()).toBe('eyJhbGciOiJub25lIn0.eyJpc3MiOiJqb2UifQ.');
    expect(screen.queryByPlaceholderText('Enter secret key for signing')).toBeNull();
  });

  it('updates the header and asks for a key when an algorithm is chosen', async () => {
    const { user } = renderApp(<jwtEncoderTool.Component />);
    await user.selectOptions(screen.getByRole('combobox'), 'HS256');
    expect(JSON.parse(header().value)).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(screen.getByText('Secret key is required for signing')).toBeTruthy();
    expect(token()).toBeNull();

    fireEvent.change(header(), {
      target: { value: '{"alg":"HS256","typ":"JWT"}' },
    });
    fireEvent.change(payload(), { target: { value: PAYLOAD } });
    fireEvent.change(secret(), { target: { value: SECRET } });
    await waitFor(() => expect(token()).toBe(SIGNED[0][1]));
    expect(screen.queryByText('Secret key is required for signing')).toBeNull();
  });

  it('replaces the token when the payload changes', async () => {
    seed({
      headerJson: '{"alg":"HS256","typ":"JWT"}',
      payloadJson: '{"a":1}',
      algorithm: 'HS256',
      secretKey: SECRET,
    });
    renderApp(<jwtEncoderTool.Component />);
    await waitFor(() => expect(token()).not.toBeNull());
    expect(token()).not.toBe(SIGNED[0][1]);
    fireEvent.change(payload(), { target: { value: PAYLOAD } });
    await waitFor(() => expect(token()).toBe(SIGNED[0][1]));
  });

  it.each(['none', 'HS256'])('reports broken header JSON with algorithm %s', async (algorithm) => {
    seed({ headerJson: '{alg', algorithm });
    const { user } = renderApp(<jwtEncoderTool.Component />);
    expect(screen.getByText('Invalid JSON in header')).toBeTruthy();
    expect(token()).toBeNull();
    await user.selectOptions(screen.getByRole('combobox'), 'HS512');
    expect(header().value).toBe('{alg');
  });

  it('reports broken payload JSON', async () => {
    seed({
      headerJson: '{"alg":"HS256"}',
      payloadJson: '{"a":}',
      algorithm: 'HS256',
      secretKey: SECRET,
    });
    renderApp(<jwtEncoderTool.Component />);
    expect(await screen.findByText('Invalid JSON in payload')).toBeTruthy();
    expect(token()).toBeNull();
  });

  it('does not produce a token for an algorithm it cannot sign', async () => {
    const importKey = vi.spyOn(crypto.subtle, 'importKey');
    seed({
      headerJson: '{"alg":"RS256"}',
      algorithm: 'HS256',
      secretKey: SECRET,
    });
    renderApp(<jwtEncoderTool.Component />);
    await Promise.resolve();
    expect(token()).toBeNull();
    expect(importKey).not.toHaveBeenCalled();
  });

  /** The token as Node's own HMAC makes it */
  const signed = (hash: string, headerJson: string, payloadJson: string) => {
    const message = [headerJson, payloadJson]
      .map((part) => Buffer.from(part).toString('base64url'))
      .join('.');
    const signature = createHmac(hash, SECRET).update(message).digest('base64url');
    return `${message}.${signature}`;
  };
  const algorithm = () => screen.getByRole<HTMLSelectElement>('combobox');

  it('signs when the header names an algorithm but "None" was selected', async () => {
    const { user } = renderApp(<jwtEncoderTool.Component />);
    fireEvent.change(header(), { target: { value: '{"alg":"HS384"}' } });
    // The form follows the header, and there is no token without a key
    expect(algorithm().value).toBe('HS384');
    expect(token()).toBeNull();
    expect(screen.getByText('Secret key is required for signing')).toBeTruthy();
    fireEvent.change(payload(), { target: { value: '{"a":1}' } });
    fireEvent.change(secret(), { target: { value: SECRET } });
    await waitFor(() =>
      expect(token()).toBe(signed('sha384', '{"alg":"HS384"}', '{"a":1}'))
    );
    await user.selectOptions(algorithm(), 'none');
    expect(JSON.parse(header().value)).toEqual({ alg: 'none' });
    expect(token()).toMatch(/\.$/);
  });

  it('says "None" when the header says none, whatever was selected', () => {
    seed({ headerJson: '{"alg":"none"}', payloadJson: '{}', algorithm: 'HS256', secretKey: SECRET });
    renderApp(<jwtEncoderTool.Component />);
    expect(algorithm().value).toBe('none');
    expect(token()).toBe('eyJhbGciOiJub25lIn0.e30.');
  });

  it('uses the selected algorithm when the header has none', async () => {
    seed({ headerJson: '{"typ":"JWT"}', payloadJson: '{}', algorithm: 'HS512', secretKey: SECRET });
    renderApp(<jwtEncoderTool.Component />);
    expect(algorithm().value).toBe('HS512');
    await waitFor(() =>
      expect(token()).toBe(signed('sha512', '{"typ":"JWT"}', '{}'))
    );
  });

  it.each([
    ['HS999', '"HS999"'],
    ['RS256', '"RS256"'],
    ['hs256', '"hs256"'],
    ['NONE', '"NONE"'],
    ['', '""'],
    ['256', '256'],
    ['null', 'null'],
  ])('names the unsupported algorithm "%s" and signs nothing', async (name, json) => {
    const sign = vi.spyOn(crypto.subtle, 'sign');
    seed({ headerJson: `{"alg":${json}}`, payloadJson: '{}', algorithm: 'HS256', secretKey: SECRET });
    const { user } = renderApp(<jwtEncoderTool.Component />);
    expect(
      screen.getByText(
        `Unsupported algorithm: ${name}. Only HS256, HS384, HS512, none are supported.`
      )
    ).toBeTruthy();
    await new Promise((done) => setTimeout(done, 20));
    expect(token()).toBeNull();
    expect(sign).not.toHaveBeenCalled();
    // The algorithm selected before can be chosen again to repair the header
    await user.selectOptions(algorithm(), 'HS256');
    expect(JSON.parse(header().value)).toEqual({ alg: 'HS256' });
    await waitFor(() =>
      expect(token()).toBe(signed('sha256', '{"alg":"HS256"}', '{}'))
    );
  });

  it.each(['null', '[]', '5'])('does not accept %s as a header', (headerJson) => {
    seed({ headerJson, payloadJson: '{}', algorithm: 'none' });
    renderApp(<jwtEncoderTool.Component />);
    expect(screen.getByText('Invalid JSON in header')).toBeTruthy();
    expect(token()).toBeNull();
  });

  it('says when signing fails', async () => {
    vi.spyOn(crypto.subtle, 'importKey').mockRejectedValue(new Error('no crypto'));
    seed({ headerJson: '{"alg":"HS256"}', payloadJson: '{}', algorithm: 'HS256', secretKey: SECRET });
    renderApp(<jwtEncoderTool.Component />);
    expect(await screen.findByText('Could not sign the token')).toBeTruthy();
    expect(token()).toBeNull();
  });

  it('ignores a signature that arrives after the input changed', async () => {
    const real = crypto.subtle.sign.bind(crypto.subtle);
    let release = () => {};
    const slow = new Promise<void>((done) => (release = done));
    vi.spyOn(crypto.subtle, 'sign').mockImplementationOnce(async (...args) => {
      await slow;
      return real(...args);
    });
    seed({ headerJson: '{"alg":"HS256"}', payloadJson: '{"n":1}', algorithm: 'HS256', secretKey: SECRET });
    renderApp(<jwtEncoderTool.Component />);
    await waitFor(() => expect(crypto.subtle.sign).toHaveBeenCalledTimes(1));
    fireEvent.change(payload(), { target: { value: '{"n":2}' } });
    const expected = signed('sha256', '{"alg":"HS256"}', '{"n":2}');
    await waitFor(() => expect(token()).toBe(expected));
    release();
    await new Promise((done) => setTimeout(done, 50));
    expect(token()).toBe(expected);
  });

  it('copies the token and returns to the example on reset', async () => {
    seed({ headerJson: '{"alg":"none"}', payloadJson: '{"iss":"joe"}' });
    const { user } = renderApp(<jwtEncoderTool.Component />);
    await user.click(screen.getByTitle('Copy'));
    expect(await navigator.clipboard.readText()).toBe(
      'eyJhbGciOiJub25lIn0.eyJpc3MiOiJqb2UifQ.'
    );
    await user.click(screen.getByTitle('Reset Tool'));
    expect(JSON.parse(payload().value)).toEqual({
      sub: '1234567890',
      name: 'John Doe',
    });
  });

  it('warns that a share link contains sensitive data', async () => {
    const { user } = renderApp(<jwtEncoderTool.Component />);
    await user.click(screen.getByTitle('Share State'));
    expect(screen.getByText('secretKey')).toBeTruthy();
    expect(screen.getByText('Sensitive Data Warning')).toBeTruthy();
  });
});
