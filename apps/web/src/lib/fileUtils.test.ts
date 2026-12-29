import { describe, expect, it } from 'vitest';
import { formatFileSize, getFileExtension, getMimeType } from './fileUtils';

describe('formatFileSize', () => {
  it.each([
    [0, 'en-US', '0 byte'],
    [1023, 'en-US', '1,023 byte'],
    [1024, 'en-US', '1 kB'],
    [1536 * 1024, 'en-US', '1.5 MB'],
    [1536 * 1024, 'es-ES', '1,5 MB'],
  ])('%i bytes in %s -> %s', (bytes, locale, expected) => {
    // Some languages put a no-break space before the unit
    expect(formatFileSize(bytes, locale).replace(/\s/, ' ')).toBe(expected);
  });
});

describe('getFileExtension', () => {
  it.each([
    ['data.json', undefined, 'json'],
    ['archive.tar.gz', undefined, 'gz'],
    ['notes.md', 'application/json', 'md'],
    ['README', 'text/html', 'html'],
    [undefined, 'text/x-yaml', 'yaml'],
    [undefined, 'application/javascript', 'js'],
    ['README', 'image/png', 'txt'],
    ['', undefined, 'txt'],
    [undefined, undefined, 'txt'],
  ])('%j with type %j -> %s', (name, type, expected) => {
    expect(getFileExtension(name, type)).toBe(expected);
  });
});

describe('getMimeType', () => {
  it.each([
    ['json', 'application/json'],
    ['YML', 'application/x-yaml'],
    ['js', 'application/javascript'],
    ['diff', 'text/plain'],
    ['unknown', 'text/plain'],
  ])('%s -> %s', (extension, expected) => {
    expect(getMimeType(extension)).toBe(expected);
  });
});
