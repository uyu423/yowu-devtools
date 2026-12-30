const MINUTE = 60_000;
const CYCLE_YEARS = 400;
/** The Gregorian calendar repeats every 400 years */
const CYCLE_MS = 146_097 * 24 * 60 * MINUTE;

/** Offset from UTC in milliseconds; the system zone when `timeZone` is omitted. */
function getOffset(date: Date, timeZone?: string): number {
  // e.g. `GMT`, `GMT-05:00`, or `GMT+08:27:52` before zones used whole minutes
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(date)
    .find((part) => part.type === 'timeZoneName')?.value;
  const [, sign, hours, minutes, seconds = '0'] =
    name?.match(/([+-])(\d{2}):(\d{2})(?::(\d{2}))?/) ?? [];
  if (!sign) return 0;
  const offset = (Number(hours) * 60 + Number(minutes)) * MINUTE + Number(seconds) * 1000;
  return sign === '-' ? -offset : offset;
}

/** Date and time at `offset`: the year, and a date whose UTC fields hold the rest. */
function getWallClock(date: Date, offset: number) {
  // Moved towards 1970 because the wall clock can lie outside the range of Date
  const direction = date.getTime() > 0 ? 1 : -1;
  const rest = new Date(date.getTime() - direction * CYCLE_MS + offset);
  return { year: rest.getUTCFullYear() + direction * CYCLE_YEARS, rest };
}

/** `yyyy-MM-ddTHH:mm:ss.SSS`, with the signed six-digit years of ISO 8601 outside 0-9999 */
function formatWallClock(date: Date, offset: number): string {
  const { year, rest } = getWallClock(date, offset);
  const isoYear =
    year >= 0 && year <= 9999
      ? String(year).padStart(4, '0')
      : `${year < 0 ? '-' : '+'}${String(Math.abs(year)).padStart(6, '0')}`;
  // toISOString() ends in `-MM-ddTHH:mm:ss.SSSZ`
  return isoYear + rest.toISOString().slice(-20, -1);
}

/** `+09:00`, or `+08:27:52` when the offset has seconds */
function formatOffset(offset: number): string {
  const time = new Date(Math.abs(offset)).toISOString().slice(11, 19);
  return (offset < 0 ? '-' : '+') + time.replace(/:00$/, '');
}

/** Short timezone name for the given instant, e.g. `EST` or `EDT`. */
export function getTimezoneAbbr(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'short',
  }).formatToParts(date);
  return parts.find((part) => part.type === 'timeZoneName')?.value ?? '';
}

/** Wall-clock time in `timeZone`, followed by its abbreviation. */
export function formatZoned(date: Date, timeZone: string): string {
  const wallClock = formatWallClock(date, getOffset(date, timeZone));
  return `${wallClock.slice(0, -4).replace('T', ' ')} ${getTimezoneAbbr(date, timeZone)}`;
}

/** Wall-clock time in the system zone, followed by its exact offset. */
export function formatLocal(date: Date): string {
  const offset = getOffset(date);
  return `${formatWallClock(date, offset).replace('T', ' ')} ${formatOffset(offset)}`;
}

/** Local ISO 8601 string that keeps milliseconds when there are any. */
export function formatLocalIso(date: Date): string {
  // ISO offsets have no seconds. As in RFC 3339 section 5.8, the nearest whole
  // minute is used for both parts, so the text still names the same instant.
  const offset = Math.round(getOffset(date) / MINUTE) * MINUTE;
  const wallClock = formatWallClock(date, offset).replace(/\.000$/, '');
  return wallClock + (offset === 0 ? 'Z' : formatOffset(offset));
}

/** Korean 12-hour date and time in Seoul. */
export function formatKorean(date: Date): string {
  const { year, rest } = getWallClock(date, getOffset(date, 'Asia/Seoul'));
  const hours = rest.getUTCHours();
  return [
    year > 0 ? `${year}년` : `기원전 ${1 - year}년`,
    `${rest.getUTCMonth() + 1}월`,
    `${rest.getUTCDate()}일`,
    hours < 12 ? '오전' : '오후',
    `${hours % 12 || 12}시`,
    `${rest.getUTCMinutes()}분`,
    `${rest.getUTCSeconds()}초`,
  ].join(' ');
}

/** Reads a date, or returns null. Unlike `new Date()`, it refuses days such as February 30. */
export function parseIso(value: string): Date | null {
  // Older versions stored years after 9999 without the required plus sign
  const text = value
    .trim()
    .replace(/^\d{5,6}(?=-)/, (year) => `+${year.padStart(6, '0')}`);
  const [, year, month, day] =
    text.match(/^([+-]?\d{4,6})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/) ?? [];
  if (year) {
    const sameCalendarYear = 2000 + (Number(year) % CYCLE_YEARS);
    const lastDay = new Date(Date.UTC(sameCalendarYear, Number(month), 0)).getUTCDate();
    if (Number(day) > lastDay) return null;
  }
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

export type Reading = { date: Date | null; error: string | null };

/** Reads the epoch field; `error` is a translation key. */
export function readEpoch(value: string, unit: 'ms' | 's'): Reading {
  const trimmed = value.trim();
  if (!trimmed) return { date: null, error: null };
  if (!/^[-]?\d+(\.\d+)?$/.test(trimmed)) {
    return { date: null, error: 'tool.time.pleaseEnterNumeric' };
  }
  // Moving the decimal point in the text is exact; 1.001 * 1000 is 1000.9999999999999
  const ms = Number(unit === 's' ? `${trimmed}e3` : trimmed);
  if (!Number.isFinite(ms)) {
    return { date: null, error: 'tool.time.numberOutOfRange' };
  }
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) {
    return { date: null, error: 'tool.time.epochValueInvalid' };
  }
  return { date, error: null };
}

/** Reads the ISO field; `error` is a translation key. */
export function readIso(value: string): Reading {
  if (!value.trim()) return { date: null, error: null };
  const date = parseIso(value);
  return { date, error: date ? null : 'tool.time.isoFormatInvalid' };
}

/** What the epoch field shows for a date */
export function formatEpochInput(date: Date | null, unit: 'ms' | 's'): string {
  if (!date) return '';
  const ms = date.getTime();
  return String(unit === 's' ? Math.floor(ms / 1000) : ms);
}

/** What the ISO field shows for a date */
export function formatIsoInput(date: Date | null, timezone: 'local' | 'utc'): string {
  if (!date) return '';
  return timezone === 'utc' ? date.toISOString() : formatLocalIso(date);
}

/** Local ISO 8601 in whole seconds, which is also valid RFC 3339 */
export function formatSeconds(date: Date): string {
  return formatLocalIso(date).replace(/\.\d{3}/, '');
}
