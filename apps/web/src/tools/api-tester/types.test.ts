import { describe, expect, it } from 'vitest';
import { formatBytes, getStatusColor, getStatusText } from './types';

describe('getStatusColor', () => {
  it.each([
    [200, 'emerald'],
    [299, 'emerald'],
    [301, 'blue'],
    [404, 'orange'],
    [499, 'orange'],
    [500, 'red'],
    [503, 'red'],
    [101, 'gray'],
    [undefined, 'gray'],
  ])('shows status %s in %s', (status, color) => {
    expect(getStatusColor(status)).toContain(`text-${color}-`);
  });
});

describe('getStatusText', () => {
  it('prefers the text sent by the server', () => {
    expect(getStatusText(200, 'Fine')).toBe('Fine');
  });

  it('falls back to the standard reason phrase when the server sends none', () => {
    expect(getStatusText(404, '')).toBe('Not Found');
    expect(getStatusText(204, '  ')).toBe('No Content');
  });

  it('returns an empty text for unknown or missing status codes', () => {
    expect(getStatusText(799)).toBe('');
    expect(getStatusText()).toBe('');
  });
});

describe('formatBytes', () => {
  it.each([
    [0, '0 B'],
    [1023, '1023 B'],
    [1024, '1 KB'],
    [1536, '1.5 KB'],
    [5 * 1024 * 1024, '5 MB'],
    [2 * 1024 ** 3, '2 GB'],
  ])('formats %i bytes as %s', (bytes, expected) => {
    expect(formatBytes(bytes)).toBe(expected);
  });
});
