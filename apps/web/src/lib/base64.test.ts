import { expect, it } from 'vitest';
import { base64ToBytes, bytesToBase64 } from './base64';

it('converts bytes that are not valid text', () => {
  expect(bytesToBase64(new Uint8Array([0, 255, 16]))).toBe('AP8Q');
  expect([...base64ToBytes('AP8Q')]).toEqual([0, 255, 16]);
});

it('converts nothing to nothing', () => {
  expect(bytesToBase64(new Uint8Array())).toBe('');
  expect(base64ToBytes('')).toHaveLength(0);
});

it('converts more bytes than a function accepts as arguments', () => {
  // 300,000 zero bytes are 100,000 groups of three, each written as AAAA
  expect(bytesToBase64(new Uint8Array(300_000))).toBe('AAAA'.repeat(100_000));
});
