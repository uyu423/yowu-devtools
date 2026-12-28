import { describe, expect, it } from 'vitest';
import type { KeyValuePair } from '../types';
import { parsePathWithQuery, sanitizePathAndParams } from '.';

const kv = (id: string, key: string, value: string): KeyValuePair => ({ id, key, value });
const pairs = (params: KeyValuePair[]) => params.map((p) => [p.key, p.value]);

describe('parsePathWithQuery', () => {
  it('returns a path without a query unchanged', () => {
    expect(parsePathWithQuery('/users/1')).toEqual({ path: '/users/1', params: [] });
  });

  it('splits and decodes the query, keeping repeated keys and empty values', () => {
    const { path, params } = parsePathWithQuery('/s?q=a%26b+c&id=1&id=2&flag');
    expect(path).toBe('/s');
    expect(pairs(params)).toEqual([
      ['q', 'a&b c'],
      ['id', '1'],
      ['id', '2'],
      ['flag', ''],
    ]);
    expect(new Set(params.map((p) => p.id)).size).toBe(4);
  });

  it('only splits at the first question mark', () => {
    const { path, params } = parsePathWithQuery('/s?next=/a?b');
    expect(path).toBe('/s');
    expect(pairs(params)).toEqual([['next', '/a?b']]);
  });
});

describe('sanitizePathAndParams', () => {
  it('leaves parameters alone when the path has no query', () => {
    const existing = [kv('1', 'a', '1')];
    expect(sanitizePathAndParams('/x', existing)).toEqual({
      sanitizedPath: '/x',
      mergedParams: existing,
    });
  });

  it('lets the path win for existing keys and appends new ones', () => {
    const { sanitizedPath, mergedParams } = sanitizePathAndParams('/x?page=2&sort=asc', [
      kv('1', 'page', '1'),
      kv('2', 'keep', 'me'),
      kv('3', '', ''),
    ]);
    expect(sanitizedPath).toBe('/x');
    expect(mergedParams[0]).toEqual({ id: '1', key: 'page', value: '2' });
    expect(pairs(mergedParams)).toEqual([
      ['page', '2'],
      ['keep', 'me'],
      ['', ''],
      ['sort', 'asc'],
    ]);
  });

  it('keeps every value of a repeated key in the path', () => {
    const merge = (path: string, existing: KeyValuePair[]) =>
      pairs(sanitizePathAndParams(path, existing).mergedParams);
    expect(merge('/x?id=1&id=2', [])).toEqual([
      ['id', '1'],
      ['id', '2'],
    ]);
    expect(merge('/x?id=1&sort=asc&id=2', [])).toEqual([
      ['id', '1'],
      ['sort', 'asc'],
      ['id', '2'],
    ]);
    expect(merge('/x?id=1&id=2', [kv('1', 'id', '9'), kv('2', 'keep', 'me')])).toEqual([
      ['id', '1'],
      ['keep', 'me'],
      ['id', '2'],
    ]);
  });

  it('replaces all existing values of a key the path sets once', () => {
    expect(
      pairs(sanitizePathAndParams('/x?id=3', [kv('1', 'id', '1'), kv('2', 'id', '2')]).mergedParams)
    ).toEqual([['id', '3']]);
  });

  it('removes a trailing question mark', () => {
    expect(sanitizePathAndParams('/x?', [])).toEqual({ sanitizedPath: '/x', mergedParams: [] });
  });
});
