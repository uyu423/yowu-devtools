import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  formatAge,
  formatDecimals,
  formatDuration,
  formatFileSize,
  formatNumber,
  formatPercent,
} from './format';

describe('formatNumber, formatDecimals and formatPercent', () => {
  it('use the separators of the language', () => {
    expect(formatNumber(1234567.5, 'en-US')).toBe('1,234,567.5');
    expect(formatNumber(1234567.5, 'es-ES')).toBe('1.234.567,5');
    expect(formatDecimals(2, 'en-US', 2)).toBe('2.00');
    expect(formatDecimals(2.345, 'es-ES', 1)).toBe('2,3');
  });

  it('show the share of a total, also of nothing', () => {
    expect(formatPercent(1, 8, 'en-US')).toBe('12.5%');
    expect(formatPercent(1, 8, 'es-ES', 2)).toBe('12,50%');
    expect(formatPercent(0, 0, 'en-US')).toBe('0.0%');
  });
});

it.each([
  [0, '0 B'],
  [0.5, '0.5 B'],
  [1023, '1,023 B'],
  [1023.999, '1 KB'],
  [1024, '1 KB'],
  [1536, '1.5 KB'],
  [5 * 1024 ** 2, '5 MB'],
  [2.25 * 1024 ** 3, '2.25 GB'],
  [3 * 1024 ** 4, '3,072 GB'],
])('formats %d bytes as %s', (bytes, text) => {
  expect(formatFileSize(bytes, 'en-US')).toBe(text);
});

it('formats sizes in the language of the page', () => {
  expect(formatFileSize(1536 * 1024, 'es-ES')).toBe('1,5 MB');
});

it.each([
  [0, '0ms'],
  [12.4, '12ms'],
  [999, '999ms'],
  [1000, '1.00s'],
  [1234, '1.23s'],
  [12_340, '12.34s'],
  [60_000, '1m 0.0s'],
  [92_500, '1m 32.5s'],
  // Rounding carries over to the next unit
  [999.6, '1.00s'],
  [59_994, '59.99s'],
  [59_996, '1m 0.0s'],
  [119_990, '2m 0.0s'],
])('formats %d ms as %s', (ms, text) => {
  expect(formatDuration(ms, 'en-US')).toBe(text);
});

it('formats durations in the language of the page', () => {
  expect(formatDuration(1234, 'es-ES')).toBe('1,23s');
  expect(formatDuration(92_500, 'es-ES')).toBe('1m 32,5s');
});

describe('formatAge', () => {
  const now = new Date(2026, 5, 20, 12).getTime();
  const MINUTE = 60_000;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    [0, 'en-US', 'now'],
    [59_999, 'ko-KR', '지금'],
    [MINUTE, 'en-US', '1 min. ago'],
    [59 * MINUTE, 'ko-KR', '59분 전'],
    [3 * 60 * MINUTE, 'en-US', '3 hr. ago'],
    [24 * 60 * MINUTE, 'en-US', 'yesterday'],
    [6 * 24 * 60 * MINUTE, 'ko-KR', '6일 전'],
    [7 * 24 * 60 * MINUTE, 'en-US', '6/13/2026'],
    [7 * 24 * 60 * MINUTE, 'es-ES', '13/6/2026'],
    // The clock was set back after the entry was saved
    [-MINUTE, 'en-US', 'now'],
  ])('shows an entry of %d ms ago in %s as %s', (age, locale, text) => {
    expect(formatAge(now - age, locale)).toBe(text);
  });
});
