import { describe, expect, it } from 'vitest';
import { formatLocalIso, formatZoned } from './utils';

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
