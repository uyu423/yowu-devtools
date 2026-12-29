/**
 * Numbers, sizes and times as text in the language of the page. Only for what people
 * read: values that are copied or parsed keep their own fixed form.
 */

/** Building a formatter is slow, and lists format hundreds of values */
const formatters = new Map<string, unknown>();

function getFormatter<Options, Formatter>(
  Constructor: new (locale: string, options?: Options) => Formatter,
  locale: string,
  options?: Options
): Formatter {
  const key = `${Constructor.name} ${locale} ${JSON.stringify(options)}`;
  let formatter = formatters.get(key) as Formatter | undefined;
  if (!formatter) {
    formatter = new Constructor(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

export const formatNumber = (
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions
) => getFormatter(Intl.NumberFormat, locale, options).format(value);

/** With exactly this many decimals */
export const formatDecimals = (
  value: number,
  locale: string,
  decimals: number
) =>
  formatNumber(value, locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

/** Share of a total, for example "12.5%" */
export const formatPercent = (
  part: number,
  total: number,
  locale: string,
  decimals = 1
) => `${formatDecimals(total > 0 ? (part / total) * 100 : 0, locale, decimals)}%`;

/** A formatter throws for an invalid date, unlike the methods of Date */
function formatWith(
  time: number | Date,
  locale: string,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = new Date(time);
  return Number.isNaN(date.getTime())
    ? String(date)
    : getFormatter(Intl.DateTimeFormat, locale, options).format(date);
}

/** For example "6/13/2026" */
export const formatDate = (
  time: number | Date,
  locale: string,
  options?: Intl.DateTimeFormatOptions
) => formatWith(time, locale, options);

/** What `toLocaleString` shows */
const DATE_TIME: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
};

/** For example "6/13/2026, 3:04:05 PM" */
export const formatDateTime = (time: number | Date, locale: string) =>
  formatWith(time, locale, DATE_TIME);

const CLOCK: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
};

/** Time of day, for example "03:04:05 PM" */
export const formatClock = (time: number | Date, locale: string) =>
  formatWith(time, locale, CLOCK);

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB'];
const roundSize = (value: number) => Math.round(value * 100) / 100;

/** For example "1.5 MB" */
export function formatFileSize(bytes: number, locale: string): string {
  let value = bytes;
  let unit = 0;
  // Compare the rounded value: 1023.999 bytes are 1 KB, not 1,024 B
  while (roundSize(value) >= 1024 && unit < SIZE_UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${formatNumber(roundSize(value), locale)} ${SIZE_UNITS[unit]}`;
}

/** For example "123ms", "1.23s" or "1m 32.5s" */
export function formatDuration(ms: number, locale: string): string {
  // Compare the rounded value: 59.996s are "1m 0.0s", not "60.00s"
  if (Math.round(ms) < 1000) return `${Math.round(ms)}ms`;
  if (Math.round(ms / 10) < 6000) {
    return `${formatDecimals(ms / 1000, locale, 2)}s`;
  }
  const tenths = Math.round(ms / 100);
  const seconds = formatDecimals((tenths % 600) / 10, locale, 1);
  return `${Math.floor(tenths / 600)}m ${seconds}s`;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "now", "5 min. ago", and the date after a week */
export function formatAge(timestamp: number, locale: string): string {
  const age = Math.max(0, Date.now() - timestamp);
  if (age >= 7 * DAY) return formatDate(timestamp, locale);

  const format = getFormatter(Intl.RelativeTimeFormat, locale, {
    numeric: 'auto',
    style: 'short',
  } as const);
  if (age < MINUTE) return format.format(0, 'second');
  if (age < HOUR) return format.format(-Math.floor(age / MINUTE), 'minute');
  if (age < DAY) return format.format(-Math.floor(age / HOUR), 'hour');
  return format.format(-Math.floor(age / DAY), 'day');
}

/** The largest unit first, with the length of one */
const DISTANCES: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * DAY],
  ['month', 30 * DAY],
  ['day', DAY],
  ['hour', HOUR],
  ['minute', MINUTE],
  ['second', SECOND],
];

/** Time from now to a moment before or after it, for example "in 3 days" */
export function formatDistance(time: number | Date, locale: string): string {
  const distance = new Date(time).getTime() - Date.now();
  const [unit, length] =
    DISTANCES.find(([, length]) => Math.abs(distance) >= length) ??
    DISTANCES[DISTANCES.length - 1];
  return getFormatter(Intl.RelativeTimeFormat, locale).format(
    Math.round(distance / length),
    unit
  );
}
