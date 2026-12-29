import { expect, it } from 'vitest';
import { createRandomKey, decodeKey, isKeyMissing } from './key';

it.each([
  ['raw', ' é', [0x20, 0xc3, 0xa9]],
  ['hex', ' 0aFF ', [10, 255]],
  ['base64', 'AP+A', [0, 255, 128]],
] as const)('decodes a key in %s', (encoding, key, bytes) => {
  expect([...decodeKey(key, encoding).bytes!]).toEqual(bytes);
});

it.each([
  ['hex', '0x0b', 'invalidHexKey'],
  ['hex', '0 b', 'invalidHexKey'],
  ['hex', 'abc', 'oddHexKey'],
  ['base64', '***', 'invalidBase64Key'],
] as const)('refuses the %s key "%s"', (encoding, key, error) => {
  expect(decodeKey(key, encoding)).toEqual({ error });
});

it('takes a space for a key only as text', () => {
  expect(isKeyMissing(' ', 'raw')).toBe(false);
  expect(isKeyMissing('', 'raw')).toBe(true);
  expect(isKeyMissing(' ', 'hex')).toBe(true);
  expect(isKeyMissing(' ', 'base64')).toBe(true);
});

it('creates a new key of 32 bytes each time', () => {
  const [first, second] = [createRandomKey(), createRandomKey()];
  expect(decodeKey(first, 'hex').bytes).toHaveLength(32);
  expect(second).not.toBe(first);
});
