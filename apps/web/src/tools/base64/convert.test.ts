import { describe, expect, it } from 'vitest';
import { convertBase64 } from './convert';

const encode = (input: string, urlSafe = false) =>
  convertBase64({ input, mode: 'encode', urlSafe });
const decode = (input: string, urlSafe = false) =>
  convertBase64({ input, mode: 'decode', urlSafe });

describe('convertBase64', () => {
  it('encodes text as UTF-8', () => {
    expect(encode('한글').result).toBe('7ZWc6riA');
    expect(encode('<<??>>').result).toBe('PDw/Pz4+');
    expect(encode('a').result).toBe('YQ==');
  });

  it('writes and reads the URL-safe form without padding', () => {
    expect(encode('<<??>>', true).result).toBe('PDw_Pz4-');
    expect(encode('a', true).result).toBe('YQ');
    expect(decode('PDw_Pz4-', true).result).toBe('<<??>>');
    expect(decode('Y\n Q', true).result).toBe('a');
  });

  it('encodes a text that is longer than one call of a function accepts', () => {
    const { result } = encode('a'.repeat(300_000));
    expect(result).toBe('YWFh'.repeat(100_000));
  });

  it('says that decoded bytes are no UTF-8', () => {
    expect(decode('/w==')).toEqual({ result: '\uFFFD', error: null, lossy: true });
  });

  it('reports text that is no Base64', () => {
    const { result, error } = decode('***');
    expect(result).toBe('');
    expect(error).toBeTruthy();
  });

  it('gives nothing for an empty input', () => {
    expect(decode('')).toEqual({ result: '', error: null, lossy: false });
  });
});
