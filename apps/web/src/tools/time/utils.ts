import { format } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';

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
  // date-fns-tz `format()` only labels the date with a zone; it does not convert it.
  const wallClock = formatInTimeZone(date, timeZone, 'yyyy-MM-dd HH:mm:ss');
  return `${wallClock} ${getTimezoneAbbr(date, timeZone)}`;
}

/** Local ISO 8601 string that keeps milliseconds when there are any. */
export function formatLocalIso(date: Date): string {
  return format(
    date,
    date.getMilliseconds() === 0
      ? "yyyy-MM-dd'T'HH:mm:ssXXX"
      : "yyyy-MM-dd'T'HH:mm:ss.SSSXXX"
  );
}
