/**
 * Schedules of the dialects cron-parser does not read correctly:
 * Quartz and AWS EventBridge (1=SUN, year field, L W #) and Jenkins (H, and
 * day of month AND day of week).
 *
 * The matching days are calculated here. cron-parser supplies the times of each
 * day, because it handles daylight saving time.
 */
import { CronExpressionParser } from 'cron-parser';
import type { CronFieldType } from '../types';

export type ScheduleSpec = 'quartz' | 'aws' | 'jenkins';

/** A field value the dialect does not allow */
export class CronFieldError extends Error {
  field: CronFieldType;
  value: string;

  constructor(field: CronFieldType, value: string) {
    super(`Invalid value "${value}" in ${field}`);
    this.field = field;
    this.value = value;
  }
}

/** Quartz and AWS cannot combine day of month and day of week */
export class DayFieldsError extends Error {}

type Fields = Record<CronFieldType, string>;
type DayRule = (
  day: number,
  lastDay: number,
  /** 0=SUN */
  weekday: (day: number) => number
) => boolean;

export interface Schedule {
  /** Seconds to year, with sample values instead of H */
  fields: Fields;
  times: string;
  months: Set<number>;
  years: Set<number>;
  matchesDay: DayRule;
}

const LIMITS: Record<CronFieldType, [number, number]> = {
  seconds: [0, 59],
  minutes: [0, 59],
  hours: [0, 23],
  dayOfMonth: [1, 31],
  month: [1, 12],
  dayOfWeek: [1, 7],
  year: [1970, 2199],
};

const NAMES: Partial<Record<CronFieldType, string[]>> = {
  month: 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' '),
  dayOfWeek: 'SUN MON TUE WED THU FRI SAT'.split(' '),
};

/** Where in the range of a field the sample value of H lies (0 to 1) */
const HASH_SAMPLES: Partial<Record<CronFieldType, number>> = {
  minutes: 0.62,
  hours: 0.17,
  dayOfMonth: 0.4,
  month: 0.55,
  dayOfWeek: 0.3,
};

function parseNumber(text: string, type: CronFieldType, raw: string): number {
  const name = NAMES[type]?.indexOf(text) ?? -1;
  const value = name >= 0 ? name + 1 : /^\d+$/.test(text) ? Number(text) : NaN;
  const [min, max] = LIMITS[type];
  if (!(value >= min && value <= max)) throw new CronFieldError(type, raw);
  return value;
}

/** Values of a Quartz or AWS field: lists, ranges, steps and names */
function parseValues(raw: string, type: CronFieldType): Set<number> {
  const [min, max] = LIMITS[type];
  const span = max - min + 1;
  const values = new Set<number>();
  for (const item of raw.split(',')) {
    const match = /^(?:\*|(\w+)(?:-(\w+))?)(?:\/(\d+))?$/.exec(item);
    if (!match) throw new CronFieldError(type, raw);
    const [, start, end, step] = match;
    const from = start ? parseNumber(start, type, raw) : min;
    let to = start && !step ? from : max;
    if (end) to = parseNumber(end, type, raw);
    // Quartz ranges may wrap around, like FRI-MON or 22-2
    if (to < from && type !== 'year') to += span;
    const increment = Number(step ?? 1);
    if (to < from || increment < 1 || increment > max) {
      throw new CronFieldError(type, raw);
    }
    for (let value = from; value <= to; value += increment) {
      values.add(((value - min) % span) + min);
    }
  }
  return values;
}

/** The Monday to Friday nearest to a day, without leaving the month */
function nearestWeekday(day: number, lastDay: number, weekday: number): number {
  if (weekday === 6) return day === 1 ? 3 : day - 1;
  if (weekday === 0) return day === lastDay ? day - 2 : day + 1;
  return day;
}

const isOpen = (raw: string) => raw === '*' || raw === '?';

function dayOfMonthRule(raw: string): DayRule {
  if (isOpen(raw)) return () => true;
  const last = /^L(?:-(\d+))?(W)?$/.exec(raw);
  if (last) {
    const offset = Number(last[1] ?? 0);
    if (offset > 30) throw new CronFieldError('dayOfMonth', raw);
    return (day, lastDay, weekday) => {
      const target = lastDay - offset;
      return (
        target > 0 &&
        day ===
          (last[2] ? nearestWeekday(target, lastDay, weekday(target)) : target)
      );
    };
  }
  const nearest = /^(\d+)W$/.exec(raw);
  if (nearest) {
    const target = parseNumber(nearest[1], 'dayOfMonth', raw);
    return (day, lastDay, weekday) =>
      target <= lastDay &&
      day === nearestWeekday(target, lastDay, weekday(target));
  }
  const days = parseValues(raw, 'dayOfMonth');
  return (day) => days.has(day);
}

function dayOfWeekRule(raw: string): DayRule {
  if (isOpen(raw)) return () => true;
  // A single L is the last day of the week, Saturday
  if (raw === 'L') return (day, _lastDay, weekday) => weekday(day) === 6;
  const special = /^(\w+)(?:L|#([1-5]))$/.exec(raw);
  if (special) {
    const target = parseNumber(special[1], 'dayOfWeek', raw) - 1;
    const nth = special[2] && Number(special[2]);
    return (day, lastDay, weekday) =>
      weekday(day) === target &&
      (nth ? Math.ceil(day / 7) === nth : day + 7 > lastDay);
  }
  const days = parseValues(raw, 'dayOfWeek');
  return (day, _lastDay, weekday) => days.has(weekday(day) + 1);
}

/**
 * Values of a Jenkins field. The rules follow hudson.scheduler.BaseParser:
 * numbers only, steps only after a range, * or H, and no wrapping ranges.
 */
function parseJenkinsValues(raw: string, type: CronFieldType): number[] {
  const [min, max] = type === 'dayOfWeek' ? [0, 7] : LIMITS[type];
  return raw.split(',').flatMap((item) => {
    const match =
      /^(?:(\d+)|(?:(\*)|(H)|(\d+)-(\d+)|H\((\d+)-(\d+)\))(?:\/(\d+))?)$/.exec(item);
    if (!match) throw new CronFieldError(type, raw);
    const [, single, , plainHash, start, end, hashStart, hashEnd, step] = match;
    // A plain H avoids days that some months lack, and counts Sunday once
    const hashMax = { dayOfMonth: 28, dayOfWeek: 6 }[type as string] ?? max;
    let from = Number(single ?? start ?? hashStart ?? min);
    const to = Number(single ?? end ?? hashEnd ?? (plainHash ? hashMax : max));
    let increment = Number(step ?? 1);
    if (from < min || to > max || from > to || increment < 1) {
      throw new CronFieldError(type, raw);
    }
    if (item.startsWith('H')) {
      const size = to - from + 1;
      if (increment > size) throw new CronFieldError(type, raw);
      const range = increment > 1 ? increment : size;
      from += Math.floor(HASH_SAMPLES[type]! * range);
      // Without a step, H is one value
      if (increment === 1) increment = size;
    }
    const values = [];
    for (let value = from; value <= to; value += increment) values.push(value);
    return values;
  });
}

function parseJenkinsSchedule(parts: string[]): Schedule {
  const read = (index: number, type: CronFieldType) => {
    const values = parseJenkinsValues(parts[index], type);
    return {
      raw: parts[index].includes('H') ? values.join(',') : parts[index],
      values: new Set(values),
    };
  };
  const minutes = read(0, 'minutes');
  const hours = read(1, 'hours');
  const dayOfMonth = read(2, 'dayOfMonth');
  const month = read(3, 'month');
  const dayOfWeek = read(4, 'dayOfWeek');
  return {
    fields: {
      seconds: '0',
      minutes: minutes.raw,
      hours: hours.raw,
      dayOfMonth: dayOfMonth.raw,
      month: month.raw,
      dayOfWeek: dayOfWeek.raw,
      year: '*',
    },
    times: `0 ${[...minutes.values]} ${[...hours.values]}`,
    months: month.values,
    years: parseValues('*', 'year'),
    // 7 is Sunday as well
    matchesDay: (day, _lastDay, weekday) =>
      dayOfMonth.values.has(day) &&
      (dayOfWeek.values.has(weekday(day)) ||
        (weekday(day) === 0 && dayOfWeek.values.has(7))),
  };
}

/** Reads the fields of an expression. Throws CronFieldError or DayFieldsError. */
export function parseSchedule(parts: string[], spec: ScheduleSpec): Schedule {
  if (spec === 'jenkins') return parseJenkinsSchedule(parts);

  // Quartz reads "/5" as "*/5"
  const upper = parts.map((part) => part.toUpperCase().replace(/^\//, '*/'));
  const [seconds, minutes, hours, dayOfMonth, month, dayOfWeek, year = '*'] =
    spec === 'aws' ? ['0', ...upper] : upper;
  const times = [
    parseValues(seconds, 'seconds'),
    parseValues(minutes, 'minutes'),
    parseValues(hours, 'hours'),
  ];
  const months = parseValues(month, 'month');
  const dayRules = [dayOfMonthRule(dayOfMonth), dayOfWeekRule(dayOfWeek)];
  const years = parseValues(year, 'year');
  if (
    (dayOfMonth === '?' && dayOfWeek === '?') ||
    (!isOpen(dayOfMonth) && !isOpen(dayOfWeek))
  ) {
    throw new DayFieldsError('Use ? in one of the day fields');
  }
  return {
    fields: { seconds, minutes, hours, dayOfMonth, month, dayOfWeek, year },
    times: times.map((values) => [...values].join(',')).join(' '),
    months,
    years,
    matchesDay: (...day) => dayRules.every((matches) => matches(...day)),
  };
}

/** The next runs after a moment; fewer than `count` if the schedule ends */
export function getNextRuns(
  { times, months, years, matchesDay }: Schedule,
  from: Date,
  utc: boolean,
  count: number
): Date[] {
  const startOf = (year: number, month: number, day: number) =>
    utc
      ? Date.UTC(year, month - 1, day)
      : new Date(year, month - 1, day).getTime();
  const runs: Date[] = [];

  for (const year of [...years].sort((a, b) => a - b)) {
    for (let month = 1; month <= 12; month++) {
      if (!months.has(month) || startOf(year, month + 1, 1) <= from.getTime()) {
        continue;
      }
      const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      const weekday = (day: number) =>
        new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      for (let day = 1; day <= lastDay; day++) {
        const end = startOf(year, month, day + 1);
        if (end <= from.getTime() || !matchesDay(day, lastDay, weekday)) {
          continue;
        }
        const start = startOf(year, month, day);
        runs.push(
          ...CronExpressionParser.parse(`${times} ${day} ${month} *`, {
            currentDate: new Date(Math.max(from.getTime(), start - 1)),
            endDate: new Date(end - 1),
            tz: utc ? 'UTC' : undefined,
          })
            .take(count - runs.length)
            .map((run) => run.toDate())
        );
        if (runs.length >= count) return runs;
      }
    }
  }
  return runs;
}
