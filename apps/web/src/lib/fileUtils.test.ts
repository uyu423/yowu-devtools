import { describe, expect, it } from 'vitest';
import { getFileExtension, getMimeType } from './fileUtils';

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
