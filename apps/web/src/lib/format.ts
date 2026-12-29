/** Numbers, sizes and times as text in the language of the page */

export const formatNumber = (
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions
) => new Intl.NumberFormat(locale, options).format(value);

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

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "now", "5 min. ago", and the date after a week */
export function formatAge(timestamp: number, locale: string): string {
  const age = Math.max(0, Date.now() - timestamp);
  if (age >= 7 * DAY) return new Date(timestamp).toLocaleDateString(locale);

  const format = new Intl.RelativeTimeFormat(locale, {
    numeric: 'auto',
    style: 'short',
  });
  if (age < MINUTE) return format.format(0, 'second');
  if (age < HOUR) return format.format(-Math.floor(age / MINUTE), 'minute');
  if (age < DAY) return format.format(-Math.floor(age / HOUR), 'hour');
  return format.format(-Math.floor(age / DAY), 'day');
}
