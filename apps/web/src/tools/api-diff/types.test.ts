import { describe, expect, it } from 'vitest';
import { formatBytes, formatMs, getStatusColor } from './types';

describe('getStatusColor', () => {
  it.each([
    [200, 'emerald'],
    [299, 'emerald'],
    [301, 'blue'],
    [404, 'orange'],
    [500, 'red'],
    [599, 'red'],
  ])('colours status %i as %s', (status, colour) => {
    expect(getStatusColor(status)).toContain(`text-${colour}-600`);
  });

  it('uses a neutral colour when there is no final status', () => {
    for (const status of [null, undefined, 0, 101]) {
      expect(getStatusColor(status)).toBe('text-gray-500');
    }
  });
});

describe('formatBytes', () => {
  it.each([
    [null, '0 B'],
    [0, '0 B'],
    [1023, '1023 B'],
    [1024, '1 KB'],
    [1536, '1.5 KB'],
    [5 * 1024 * 1024, '5 MB'],
    [2.25 * 1024 ** 3, '2.25 GB'],
  ])('formats %s bytes as %s', (bytes, text) => {
    expect(formatBytes(bytes)).toBe(text);
  });
});

describe('formatMs', () => {
  it.each([
    [null, '-'],
    [0, '0ms'],
    [999, '999ms'],
    [1000, '1.00s'],
    [12340, '12.34s'],
  ])('formats %s as %s', (ms, text) => {
    expect(formatMs(ms)).toBe(text);
  });
});
