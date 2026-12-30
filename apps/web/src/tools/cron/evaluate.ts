import { CronExpressionParser } from 'cron-parser';
import cronstrue from 'cronstrue';
import 'cronstrue/locales/ko';
import 'cronstrue/locales/ja';
import 'cronstrue/locales/zh_CN';
import 'cronstrue/locales/es';
import type { CronToolState } from './state';
import {
  CRON_SPECS,
  type CronFieldType,
  type CronSpec,
  type CronWarning,
  type ParsedCronField,
} from './types';
import {
  detectCronSpec,
  expandMacro,
  getFieldOrder,
  normalizeCronExpression,
  parseCronExpression,
  toAwsFormat,
  usesSevenForSunday,
  withoutNames,
} from './parsers';
import { CronFieldError, DayFieldsError, getNextRuns, parseSchedule } from './parsers/schedule';

/** Our locale codes and those of cronstrue */
const CRONSTRUE_LOCALES: Record<string, string> = {
  'en-US': 'en',
  'ko-KR': 'ko',
  'ja-JP': 'ja',
  'zh-CN': 'zh_CN',
  'es-ES': 'es',
};

/** Why there is no result. The component puts it into words. */
export type CronProblem =
  | { type: 'empty' }
  | { type: 'fieldCount'; expected: number; actual: number }
  | { type: 'noRuns' }
  | { type: 'field'; field: CronFieldType; value: string }
  | { type: 'dayFields' }
  /** The message of the library that rejected the expression */
  | { type: 'other'; message: string };

export interface CronEvaluation {
  description: string;
  nextRuns: Date[];
  problem: CronProblem | null;
  normalized: string;
  awsFormat?: string;
  detectedSpec: CronSpec;
  fields: ParsedCronField[];
  warnings: CronWarning[];
}

/** The time now as a "datetime-local" field writes it, in the selected timezone */
export function getCurrentDateTimeString(timezone: CronToolState['timezone']): string {
  const now = new Date();
  if (timezone === 'utc') {
    return now.toISOString().slice(0, 16);
  }
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * The "From" field has no zone: it is a time in the selected timezone.
 * Older saved values may be full ISO strings.
 */
export function getStartDate(value: string | undefined, utc: boolean): Date {
  const hasZone = /T.*(Z|[+-]\d{2}:?\d{2})$/i.test(value ?? '');
  const date = new Date(value && utc && !hasZone ? `${value}Z` : (value ?? NaN));
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

class ProblemError extends Error {
  readonly problem: CronProblem;

  constructor(problem: CronProblem) {
    super(problem.type);
    this.problem = problem;
  }
}

function toProblem(error: unknown): CronProblem {
  if (error instanceof ProblemError) return error.problem;
  if (error instanceof CronFieldError) {
    return { type: 'field', field: error.field, value: error.value };
  }
  if (error instanceof DayFieldsError) return { type: 'dayFields' };
  return { type: 'other', message: (error as Error).message };
}

/** Next runs and description of the expression in the state */
export function evaluateCron(state: CronToolState, locale: string): CronEvaluation {
  if (!state.expression.trim()) {
    return {
      description: '',
      nextRuns: [],
      problem: { type: 'empty' },
      normalized: '',
      detectedSpec: 'unix',
      fields: [],
      warnings: [],
    };
  }

  const parseResult = parseCronExpression(state.expression, state.spec);
  const { normalized } = normalizeCronExpression(state.expression);
  const effectiveExpression = expandMacro(normalized, parseResult.detectedSpec) || normalized;

  try {
    const parts = effectiveExpression.trim().split(/\s+/);
    const detectedSpec = state.spec === 'auto' ? detectCronSpec(state.expression) : state.spec;

    const { fieldCount } = CRON_SPECS[detectedSpec];
    const [expectedMin, expectedMax] = Array.isArray(fieldCount)
      ? fieldCount
      : [fieldCount, fieldCount];
    // The seconds option allows six fields
    const expected = state.hasSeconds && detectedSpec !== 'jenkins' ? 6 : expectedMin;
    if ((parts.length < expectedMin || parts.length > expectedMax) && parts.length !== expected) {
      throw new ProblemError({ type: 'fieldCount', expected, actual: parts.length });
    }

    const utc = state.timezone === 'utc';
    const from = getStartDate(state.fromDateTime, utc);
    let runs: Date[] = [];
    let describedExpression = effectiveExpression;

    if (detectedSpec === 'quartz' || detectedSpec === 'aws' || detectedSpec === 'jenkins') {
      const schedule = parseSchedule(parts, detectedSpec);
      runs = getNextRuns(schedule, from, utc, state.nextCount);
      if (runs.length === 0) throw new ProblemError({ type: 'noRuns' });
      describedExpression = Object.values(schedule.fields).join(' ');
    } else {
      // cron-parser would pick a new random time for H on every call
      const hashIndex = parts.findIndex((part) => /H/i.test(withoutNames(part)));
      if (hashIndex >= 0) {
        const order = getFieldOrder('auto', parts.length);
        throw new CronFieldError(order[hashIndex], parts[hashIndex]);
      }
      // cron-parser accepts 7 as Sunday, Kubernetes does not
      if (detectedSpec === 'k8s' && usesSevenForSunday(parts[4])) {
        throw new CronFieldError('dayOfWeek', parts[4]);
      }
      const expression = CronExpressionParser.parse(effectiveExpression, {
        currentDate: from,
        tz: utc ? 'UTC' : undefined,
      });
      for (let i = 0; i < state.nextCount; i++) {
        runs.push(expression.next().toDate());
      }
    }

    let description = '';
    try {
      description = cronstrue.toString(describedExpression, {
        use24HourTimeFormat: true,
        throwExceptionOnParseError: false,
        locale: CRONSTRUE_LOCALES[locale] || 'en',
        dayOfWeekStartIndexZero: detectedSpec !== 'quartz' && detectedSpec !== 'aws',
      });
    } catch {
      description = '';
    }

    return {
      description,
      nextRuns: runs,
      problem: null,
      normalized: effectiveExpression,
      awsFormat: toAwsFormat(effectiveExpression, detectedSpec),
      detectedSpec,
      fields: parseResult.fields,
      warnings: parseResult.warnings,
    };
  } catch (error) {
    return {
      description: '',
      nextRuns: [],
      problem: toProblem(error),
      normalized: effectiveExpression,
      detectedSpec: parseResult.detectedSpec,
      fields: [],
      warnings: [],
    };
  }
}
