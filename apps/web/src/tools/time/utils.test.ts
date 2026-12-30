import { describe, expect, it } from 'vitest';
import {
  formatEpochInput,
  formatIsoInput,
  formatLocalIso,
  formatSeconds,
  formatZoned,
  readEpoch,
  readIso,
} from './utils';

describe('reading the fields', () => {
  it('reads an epoch in the selected unit, exactly', () => {
    expect(readEpoch(' 1700000000123 ', 'ms').date?.getTime()).toBe(1700000000123);
    expect(readEpoch('1.001', 's').date?.getTime()).toBe(1001);
    expect(readEpoch('-1', 's').date?.getTime()).toBe(-1000);
  });

  it.each([
    ['12a', 'ms', 'tool.time.pleaseEnterNumeric'],
    ['1'.repeat(400), 'ms', 'tool.time.numberOutOfRange'],
    ['8640000000000001', 'ms', 'tool.time.epochValueInvalid'],
  ] as const)('reports what is wrong with %s', (value, unit, error) => {
    expect(readEpoch(value, unit)).toEqual({ date: null, error });
  });

  it('has neither a date nor an error for an empty field', () => {
    expect(readEpoch('  ', 'ms')).toEqual({ date: null, error: null });
    expect(readIso('  ')).toEqual({ date: null, error: null });
  });

  it('reads the ISO field', () => {
    expect(readIso('2026-01-15T12:00:00Z').date?.getTime()).toBe(Date.UTC(2026, 0, 15, 12));
    expect(readIso('2026-02-30')).toEqual({ date: null, error: 'tool.time.isoFormatInvalid' });
  });
});

describe('writing the fields', () => {
  const date = new Date(Date.UTC(2026, 0, 15, 12, 0, 0, 500));

  it('writes the epoch in whole units', () => {
    expect(formatEpochInput(date, 'ms')).toBe('1768478400500');
    expect(formatEpochInput(date, 's')).toBe('1768478400');
    expect(formatEpochInput(null, 's')).toBe('');
  });

  it('writes the ISO field in the selected timezone', () => {
    expect(formatIsoInput(date, 'utc')).toBe('2026-01-15T12:00:00.500Z');
    expect(formatIsoInput(date, 'local')).toBe(formatLocalIso(date));
    expect(formatIsoInput(null, 'utc')).toBe('');
  });

  it('writes whole seconds for RFC 3339', () => {
    const local = formatSeconds(date);
    expect(local).not.toContain('.500');
    expect(new Date(local).getTime()).toBe(Date.UTC(2026, 0, 15, 12));
  });
});

describe('formatZoned', () => {
  const winter = new Date('2026-01-15T12:00:00Z');
  const summer = new Date('2026-07-15T12:00:00Z');

  it.each([
    ['America/New_York', winter, '2026-01-15 07:00:00 EST'],
    ['America/New_York', summer, '2026-07-15 08:00:00 EDT'],
    ['America/Los_Angeles', winter, '2026-01-15 04:00:00 PST'],
    ['America/Los_Angeles', summer, '2026-07-15 05:00:00 PDT'],
    ['Europe/London', winter, '2026-01-15 12:00:00 GMT'],
    ['Asia/Seoul', winter, '2026-01-15 21:00:00 GMT+9'],
    ['Asia/Shanghai', winter, '2026-01-15 20:00:00 GMT+8'],
  ])('converts to %s wall-clock time (%s)', (zone, date, expected) => {
    expect(formatZoned(date, zone)).toBe(expected);
  });

  it('crosses the date line', () => {
    const date = new Date('2026-01-01T03:00:00Z');
    expect(formatZoned(date, 'America/New_York')).toBe('2025-12-31 22:00:00 EST');
  });
});

describe('formatLocalIso', () => {
  it('round-trips milliseconds', () => {
    const ms = 1700000000123;
    expect(new Date(formatLocalIso(new Date(ms))).getTime()).toBe(ms);
  });

  it('omits the fraction for whole seconds', () => {
    expect(formatLocalIso(new Date(1700000000000))).not.toContain('.');
  });
});
