/// <reference types="node" />
import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { encodeJwt, selectAlgorithm } from './encode';

const INPUT = {
  headerJson: '{ "alg": "HS256" }',
  payloadJson: '{ "a": 1 }',
  algorithm: 'none',
  secretKey: 'k',
} as const;

describe('encodeJwt', () => {
  it.each([
    ['HS256', 'sha256'],
    ['HS384', 'sha384'],
    ['HS512', 'sha512'],
  ])('signs with %s as Node does', (alg, hash) => {
    const part = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString('base64url');
    const message = `${part({ alg })}.${part({ n: 'é' })}`;
    const secretKey = '키 with ünicode'.repeat(20);
    expect(
      encodeJwt({
        ...INPUT,
        headerJson: JSON.stringify({ alg }),
        payloadJson: '{"n":"é"}',
        secretKey,
      }).token
    ).toBe(
      `${message}.${createHmac(hash, secretKey).update(message).digest('base64url')}`
    );
  });

  it.each([
    ['header', { headerJson: '[]' }],
    ['header', { headerJson: '{' }],
    ['payload', { payloadJson: '{' }],
    ['algorithm', { headerJson: '{"alg":"RS256"}' }],
    ['algorithm', { headerJson: '{"alg":"toString"}' }],
    ['secretKey', { secretKey: '' }],
  ])('has no token, but the error "%s", for %j', (error, change) => {
    expect(encodeJwt({ ...INPUT, ...change })).toMatchObject({
      token: null,
      error,
    });
  });
});

it('writes a selected algorithm into the header and keeps the rest', () => {
  expect(selectAlgorithm('{"kid":"1","alg":"none"}', 'HS512')).toEqual({
    algorithm: 'HS512',
    headerJson: '{\n  "kid": "1",\n  "alg": "HS512"\n}',
  });
  expect(selectAlgorithm('{oops', 'HS512')).toEqual({ algorithm: 'HS512' });
});
