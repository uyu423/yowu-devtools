import { afterEach, describe, expect, it, vi } from 'vitest';
import { evaluateCron, getCurrentDateTimeString, getStartDate } from './evaluate';
import { DEFAULT_STATE, changeSpec, type CronToolState } from './state';

const evaluate = (state: Partial<CronToolState>) =>
  evaluateCron(
    { ...DEFAULT_STATE, timezone: 'utc', fromDateTime: '2030-01-01T00:00', ...state },
    'en-US'
  );

const isoRuns = (state: Partial<CronToolState>) =>
  evaluate(state)
    .nextRuns.slice(0, 2)
    .map((date) => date.toISOString());

afterEach(() => vi.useRealTimers());

describe('evaluateCron', () => {
  it('lists as many runs as asked for, after the start', () => {
    expect(evaluate({ expression: '0 12 * * *' }).nextRuns).toHaveLength(10);
    expect(isoRuns({ expression: '0 12 * * *' })).toEqual([
      '2030-01-01T12:00:00.000Z',
      '2030-01-02T12:00:00.000Z',
    ]);
    expect(evaluate({ expression: '0 12 * * *', nextCount: 20 }).nextRuns).toHaveLength(20);
  });

  it('calculates Quartz expressions with its own schedule', () => {
    // 1 January 2030 is a Tuesday, so the first Monday is the 7th
    expect(isoRuns({ expression: '0 0 9 ? * 2#1', spec: 'quartz' })).toEqual([
      '2030-01-07T09:00:00.000Z',
      '2030-02-04T09:00:00.000Z',
    ]);
  });

  it('describes the expression in the language of the page', () => {
    const state = { ...DEFAULT_STATE, expression: '*/5 * * * *' };
    expect(evaluateCron(state, 'en-US').description).toBe('Every 5 minutes');
    expect(evaluateCron(state, 'ko-KR').description).toBe('5분마다');
    // A language cronstrue is not told about gets English
    expect(evaluateCron(state, 'fr-FR').description).toBe('Every 5 minutes');
  });

  it('expands a macro', () => {
    const result = evaluate({ expression: '@daily', spec: 'k8s' });
    expect(result.normalized).toBe('0 0 * * *');
    expect(result.detectedSpec).toBe('k8s');
  });

  it.each([
    ['nothing', { expression: '  ' }, { type: 'empty' }],
    ['too few fields', { expression: '* * *' }, { type: 'fieldCount', expected: 5, actual: 3 }],
    [
      'too many fields with the seconds option',
      { expression: '* * * * * * *', spec: 'unix' as const, hasSeconds: true },
      { type: 'fieldCount', expected: 6, actual: 7 },
    ],
    [
      'H outside Jenkins',
      { expression: 'H * * * *', spec: 'unix' as const },
      { type: 'field', field: 'minutes', value: 'H' },
    ],
    [
      '7 as Sunday in Kubernetes',
      { expression: '0 0 * * 7', spec: 'k8s' as const },
      { type: 'field', field: 'dayOfWeek', value: '7' },
    ],
    [
      'both day fields in Quartz',
      { expression: '0 0 0 1 * MON', spec: 'quartz' as const },
      { type: 'dayFields' },
    ],
    [
      'a year that is over',
      { expression: '0 0 0 1 1 ? 2020', spec: 'quartz' as const },
      { type: 'noRuns' },
    ],
  ])('reports %s', (_, state, problem) => {
    const result = evaluate(state);
    expect(result.problem).toEqual(problem);
    expect(result.nextRuns).toEqual([]);
    expect(result.description).toBe('');
  });

  it('passes on the message of the parser', () => {
    const { problem } = evaluate({ expression: '99 * * * *' });
    expect(problem).toMatchObject({ type: 'other' });
    expect((problem as { message: string }).message).toContain('99');
  });
});

describe('start of the runs', () => {
  it('reads a time without a zone in the selected timezone', () => {
    expect(getStartDate('2030-05-01T10:30', true).toISOString()).toBe('2030-05-01T10:30:00.000Z');
    expect(getStartDate('2030-05-01T10:30', false)).toEqual(new Date(2030, 4, 1, 10, 30));
  });

  it('keeps the zone of an older saved value', () => {
    expect(getStartDate('2030-05-01T10:30:00+09:00', true).toISOString()).toBe(
      '2030-05-01T01:30:00.000Z'
    );
  });

  it('is now without a usable value', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2030-05-01T10:30:00Z'));
    expect(getStartDate(undefined, true).toISOString()).toBe('2030-05-01T10:30:00.000Z');
    expect(getStartDate('soon', true).toISOString()).toBe('2030-05-01T10:30:00.000Z');
  });

  it('writes the time now as the field does', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2030, 0, 2, 3, 4));
    expect(getCurrentDateTimeString('local')).toBe('2030-01-02T03:04');
    expect(getCurrentDateTimeString('utc')).toBe(new Date().toISOString().slice(0, 16));
  });
});

describe('changeSpec', () => {
  it.each([
    ['quartz', true],
    ['unix-seconds', true],
    ['unix', false],
    ['k8s', false],
    ['jenkins', false],
  ] as const)('sets the seconds option of %s', (spec, hasSeconds) => {
    expect(changeSpec(spec)).toEqual({ spec, hasSeconds });
  });

  it('leaves the option as it is for the other specs', () => {
    expect(changeSpec('auto')).toEqual({ spec: 'auto' });
    expect(changeSpec('aws')).toEqual({ spec: 'aws' });
  });
});
