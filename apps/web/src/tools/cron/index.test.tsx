import { fireEvent, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildToolStateKey } from '@/lib/storageKeys';
import { getToolStateStore } from '@/lib/toolStateStore';
import { readStoredTool } from '@/test/leavePage';
import { renderApp } from '@/test/renderApp';
import { cronTool } from '.';

function seed(state: object) {
  localStorage.setItem(
    buildToolStateKey('cron'),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

const expressionInput = () =>
  screen.getByPlaceholderText<HTMLInputElement>('*/5 * * * *');
const baseTime = () =>
  document.querySelector<HTMLInputElement>('input[type="datetime-local"]')!;

/** Dates in the "Next Scheduled Dates" list */
const nextRuns = () =>
  screen
    .queryAllByText(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/)
    .map((node) => node.textContent);
const description = () =>
  screen
    .queryByRole('heading', { name: 'Human readable' })
    ?.parentElement!.nextElementSibling!.querySelector('p')!.textContent ?? null;

function open(state: object, path = '/cron/') {
  seed(state);
  return renderApp(<cronTool.Component />, path);
}

function clock(now: number | Date) {
  vi.useFakeTimers({ toFake: ['Date'], now });
}

beforeEach(() => {
  vi.spyOn(toast, 'success');
});

describe('next runs in UTC', () => {
  // Thursday
  beforeEach(() => clock(Date.UTC(2026, 0, 15, 10, 7, 30)));

  it.each<[string, string, string, string, string[]]>([
    [
      'UNIX steps',
      '*/5 * * * *',
      'unix',
      'Every 5 minutes',
      ['2026-01-15 10:10:00', '2026-01-15 10:15:00', '2026-01-15 10:20:00'],
    ],
    [
      'UNIX weekdays',
      '30 9 * * 1-5',
      'unix',
      'At 09:30, Monday through Friday',
      ['2026-01-16 09:30:00', '2026-01-19 09:30:00', '2026-01-20 09:30:00'],
    ],
    [
      'the leap day',
      '0 0 29 2 *',
      'unix',
      'At 00:00, on day 29 of the month, only in February',
      ['2028-02-29 00:00:00', '2032-02-29 00:00:00', '2036-02-29 00:00:00'],
    ],
    [
      'a seconds field',
      '30 0 12 * * *',
      'unix-seconds',
      'At 12:00:30',
      ['2026-01-15 12:00:30', '2026-01-16 12:00:30', '2026-01-17 12:00:30'],
    ],
    [
      'Quartz weekday names',
      '0 0 12 ? * MON-FRI',
      'quartz',
      'At 12:00, Monday through Friday',
      ['2026-01-15 12:00:00', '2026-01-16 12:00:00', '2026-01-19 12:00:00'],
    ],
    [
      'the last day of the month in Quartz',
      '0 0 12 L * ?',
      'quartz',
      'At 12:00, on the last day of the month',
      ['2026-01-31 12:00:00', '2026-02-28 12:00:00', '2026-03-31 12:00:00'],
    ],
    [
      'a Kubernetes macro',
      '@weekly',
      'k8s',
      'At 00:00, only on Sunday',
      ['2026-01-18 00:00:00', '2026-01-25 00:00:00', '2026-02-01 00:00:00'],
    ],
    [
      'a Jenkins schedule without hash',
      '0 4 * * 6',
      'jenkins',
      'At 04:00, only on Saturday',
      ['2026-01-17 04:00:00', '2026-01-24 04:00:00', '2026-01-31 04:00:00'],
    ],
  ])('calculates %s', (_name, expression, spec, explanation, runs) => {
    open({ expression, spec, timezone: 'utc' });
    expect(description()).toBe(explanation);
    expect(nextRuns()).toHaveLength(10);
    expect(nextRuns().slice(0, 3)).toEqual(runs);
  });

  it('runs on either day when day-of-month and day-of-week are both set', () => {
    open({ expression: '0 0 20 * 5', timezone: 'utc' });
    // Fridays 16, 23 and 30 January, and Tuesday the 20th
    expect(nextRuns().slice(0, 4)).toEqual([
      '2026-01-16 00:00:00',
      '2026-01-20 00:00:00',
      '2026-01-23 00:00:00',
      '2026-01-30 00:00:00',
    ]);
    expect(screen.getByText(/they use OR semantics/)).toBeTruthy();
  });

  it('spreads a Jenkins hash schedule over one run per hour', () => {
    open({ expression: 'H * * * *', timezone: 'utc' });
    const runs = nextRuns() as string[];
    expect(runs).toHaveLength(10);
    expect(new Set(runs.map((run) => run.slice(14))).size).toBe(1);
    expect(new Set(runs.map((run) => run.slice(0, 13))).size).toBe(10);
    expect(screen.getByText('Spec: Jenkins')).toBeTruthy();
    expect(
      screen.getByText('H - Hash-based value for load distribution')
    ).toBeTruthy();
  });

  it('describes the time until each run', () => {
    open({ expression: '0 12 * * *', timezone: 'utc' });
    // 10:07:30 to 12:00 is 1 hour and 52 minutes
    expect(screen.getByText('in 2 hours')).toBeTruthy();
  });

  it('copies the runs as ISO 8601', async () => {
    const { user } = open({ expression: '0 0 1 * *', timezone: 'utc' });
    await user.click(screen.getByTitle('Copy as ISO'));
    const lines = (await navigator.clipboard.readText()).split('\n');
    expect(lines).toHaveLength(10);
    expect(lines[0]).toBe('2026-02-01T00:00:00.000Z');
    expect(lines[9]).toBe('2026-11-01T00:00:00.000Z');
    expect(toast.success).toHaveBeenCalledWith('Next runs copied.');
  });

  it('shows the current UTC time as the base', () => {
    open({ timezone: 'utc' });
    expect(baseTime().value).toBe('2026-01-15T10:07');
    expect(screen.getByText('(UTC)')).toBeTruthy();
  });
});

describe('next runs in local time', () => {
  // Built from local parts, so the expectations hold in every system time zone
  beforeEach(() => clock(new Date(2026, 0, 15, 10, 7, 30)));

  it('uses the system time zone by default', async () => {
    const { user } = open({ expression: '0 0 * * *' });
    expect(nextRuns().slice(0, 2)).toEqual([
      '2026-01-16 00:00:00',
      '2026-01-17 00:00:00',
    ]);
    await user.click(screen.getByTitle('Copy as ISO'));
    expect((await navigator.clipboard.readText()).split('\n')[0]).toBe(
      new Date(2026, 0, 16).toISOString()
    );
  });

  it('starts from the chosen date and returns to the current time', async () => {
    const { user } = open({ expression: '0 9 * * *' });
    expect(baseTime().value).toBe('2026-01-15T10:07');
    fireEvent.change(baseTime(), { target: { value: '2030-06-01T08:00' } });
    expect(nextRuns()[0]).toBe('2030-06-01 09:00:00');
    await user.click(screen.getByRole('button', { name: 'Now' }));
    expect(baseTime().value).toBe('2026-01-15T10:07');
    expect(nextRuns()[0]).toBe('2026-01-16 09:00:00');
    fireEvent.change(baseTime(), { target: { value: '2030-06-01T08:00' } });
    fireEvent.change(baseTime(), { target: { value: '' } });
    expect(nextRuns()[0]).toBe('2026-01-16 09:00:00');
  });

  it('switches the time zone and the number of runs', async () => {
    const { user } = open({ expression: '0 0 * * *' });
    await user.click(screen.getByRole('button', { name: / 10 items$/ }));
    await user.click(screen.getByRole('option', { name: '20 items' }));
    expect(nextRuns()).toHaveLength(20);
    const before = readStoredTool('cron').state;
    expect(before).toMatchObject({ nextCount: 20, timezone: 'local' });

    await user.click(screen.getByRole('button', { name: / Local$/ }));
    await user.click(screen.getByRole('option', { name: 'UTC' }));
    await user.click(screen.getByTitle('Copy as ISO'));
    expect((await navigator.clipboard.readText()).split('\n')[0]).toMatch(
      /^2026-01-1[56]T00:00:00\.000Z$/
    );
  });
});

describe('input and errors', () => {
  it('explains the expression while the user types', () => {
    renderApp(<cronTool.Component />);
    expect(description()).toBe('Every 5 minutes');
    fireEvent.change(expressionInput(), { target: { value: '0 12 * * *' } });
    expect(description()).toBe('At 12:00');
  });

  it.each([
    ['', 'Enter a cron expression.'],
    ['* * * *', 'Expected 5 fields but received 4.'],
    ['61 * * * *', /got value 61 expected range 0-59/],
    ['0 0 30 2 *', /Invalid explicit day of month/],
    ['a b c d e', /Invalid characters/],
  ])('reports the problem in %j', (expression, message) => {
    open({ expression });
    expect(screen.getByText('Cron parsing error')).toBeTruthy();
    expect(screen.getByText(message)).toBeTruthy();
    expect(nextRuns()).toEqual([]);
    expect(description()).toBeNull();
  });

  it('rejects a seconds field in a dialect without seconds', () => {
    open({ expression: '0 0 12 * * *', spec: 'k8s' });
    expect(
      screen.getByText('Expected 5 fields but received 6.')
    ).toBeTruthy();
  });

  it.each(['7', '07', '5-7', '1,7', '1-7/2'])(
    'rejects %s as a day of the week in Kubernetes only',
    (days) => {
      const expression = `0 0 * * ${days}`;
      const { unmount } = open({ expression, spec: 'k8s' });
      expect(
        screen.getByText(`Invalid value "${days}" in the "Day of Week" field.`)
      ).toBeTruthy();
      expect(nextRuns()).toEqual([]);
      unmount();
      open({ expression, spec: 'unix' });
      expect(screen.queryByText('Cron parsing error')).toBeNull();
      expect(nextRuns()).toHaveLength(10);
    }
  );

  it.each(['0', '5-6', '*/7', 'SUN'])(
    'accepts %s as a day of the week in Kubernetes',
    (days) => {
      open({ expression: `7 7 * * ${days}`, spec: 'k8s' });
      expect(screen.queryByText('Cron parsing error')).toBeNull();
      expect(nextRuns()).toHaveLength(10);
    }
  );

  it('accepts six fields when seconds are switched on', () => {
    clock(Date.UTC(2026, 0, 15, 10, 7, 30));
    open({
      expression: '15 0 12 * * *',
      spec: 'unix',
      hasSeconds: true,
      timezone: 'utc',
    });
    expect(nextRuns()[0]).toBe('2026-01-15 12:00:15');
  });
});

describe('dialects', () => {
  async function chooseSpec(
    user: ReturnType<typeof renderApp>['user'],
    from: string,
    to: string
  ) {
    await user.click(screen.getByRole('button', { name: `Spec ${from}` }));
    await user.click(screen.getByRole('option', { name: to }));
  }

  it('shows the normalized form of an AWS schedule', () => {
    open({ expression: 'cron(0 12 * * ? *)' });
    expect(description()).toBe('At 12:00');
    expect(screen.getByText('Spec: AWS EventBridge')).toBeTruthy();
    expect(screen.getByText('0 12 * * ? *')).toBeTruthy();
    expect(screen.getByText('cron(0 12 * * ? *)')).toBeTruthy();
    expect(screen.getByText('W - Nearest weekday')).toBeTruthy();
  });

  it('describes the chosen dialect and links it to the seconds option', async () => {
    const { user } = open({ expression: '0 0 12 ? * MON' });
    const seconds = () =>
      screen.getByRole<HTMLButtonElement>('checkbox', {
        name: /Include seconds field/,
      });
    expect(seconds().getAttribute('aria-checked')).toBe('false');

    await chooseSpec(user, 'Auto Detect', 'Quartz');
    expect(
      screen.getByText('Quartz Scheduler format (supports ? L W #)')
    ).toBeTruthy();
    expect(seconds().getAttribute('aria-checked')).toBe('true');

    await chooseSpec(user, 'Quartz', 'Jenkins');
    expect(seconds().getAttribute('aria-checked')).toBe('false');
    expect(seconds().disabled).toBe(true);
    expect(
      screen.getByText('Expected 5 fields but received 6.')
    ).toBeTruthy();

    await chooseSpec(user, 'Jenkins', 'AWS EventBridge');
    expect(seconds().disabled).toBe(false);
    await user.click(seconds());
    expect(seconds().getAttribute('aria-checked')).toBe('true');
  });

  it('changes the dialect and its seconds in one step', async () => {
    const { user } = open({ expression: '0 0 12 ? * MON' });
    const onChange = vi.fn();
    const stop = getToolStateStore('cron', {}).subscribe(onChange);
    await chooseSpec(user, 'Auto Detect', 'Quartz');
    stop();
    expect(onChange).toHaveBeenCalledOnce();
    expect(readStoredTool('cron').state).toMatchObject({
      spec: 'quartz',
      hasSeconds: true,
    });
  });

  it('warns when a dialect needs a question mark', () => {
    const { unmount } = open({ expression: '0 0 12 1 * MON', spec: 'quartz' });
    expect(
      screen.getByText(/^Must use \? in either day-of-month/)
    ).toBeTruthy();
    unmount();
    open({ expression: '0 12 * * * *', spec: 'aws' });
    expect(
      screen.getByText(/^AWS EventBridge: Cannot use \* in both/)
    ).toBeTruthy();
  });

  it('warns about short hashed day intervals in Jenkins', () => {
    open({ expression: '0 0 H/3 * *', spec: 'jenkins' });
    expect(screen.getByText(/^Jenkins H token: Short intervals/)).toBeTruthy();
  });

  it('breaks the expression down into named fields', async () => {
    const { user } = open({ expression: '0 0 12 L * ?' });
    expect(screen.queryByText('Day of Month')).toBeNull();
    const toggle = screen.getByRole('button', { name: 'Field Breakdown' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await user.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const field = (label: string) =>
      screen.getByText(label).parentElement!.textContent;
    expect(field('Seconds')).toBe('Seconds0' + '0');
    expect(field('Hours')).toBe('Hours12' + '12');
    expect(field('Day of Month')).toBe('Day of MonthL' + 'last day of month' + 'L');
    expect(field('Month')).toBe('Month*' + 'every');
    await user.click(toggle);
    expect(screen.queryByText('Day of Month')).toBeNull();
  });
});

describe('field breakdown texts', () => {
  it.each([
    ['0 0 12 ? * 2#1', 'Day of Week', '1st occurrence of day 2', '요일', '1번째 지정 요일(2)'],
    ['0 0 12 ? * 2#2', 'Day of Week', '2nd occurrence of day 2', '요일', '2번째 지정 요일(2)'],
    ['0 0 12 ? * 2#3', 'Day of Week', '3rd occurrence of day 2', '요일', '3번째 지정 요일(2)'],
    ['0 0 12 ? * 2#4', 'Day of Week', '4th occurrence of day 2', '요일', '4번째 지정 요일(2)'],
    ['0 0 12 ? * 2#5', 'Day of Week', '5th occurrence of day 2', '요일', '5번째 지정 요일(2)'],
    ['0 0 12 ? * 6L', 'Day of Week', 'last occurrence of day 6', '요일', '마지막 지정 요일(6)'],
    ['0 0 12 ? * L', 'Day of Week', 'last day of week', '요일', '한 주의 마지막 날'],
    ['0 0 12 ? * MON,FRI', 'Day of Week', 'MON, FRI', '요일', 'MON, FRI'],
    ['0 0 12 L * ?', 'Day of Month', 'last day of month', '일(월 기준)', '그 달의 마지막 날'],
    ['0 0 12 LW * ?', 'Day of Month', 'last weekday of month', '일(월 기준)', '그 달의 마지막 평일'],
    ['0 0 12 L-3 * ?', 'Day of Month', '3 days before the last day of month', '일(월 기준)', '그 달의 마지막 날 3일 전'],
    ['0 0 12 15W * ?', 'Day of Month', 'nearest weekday to 15', '일(월 기준)', '15일에 가장 가까운 평일'],
    ['0 0 12 ? * 2', 'Day of Month', 'no specific value', '일(월 기준)', '지정하지 않음'],
    ['0 0 9-17 * * ?', 'Hours', '9 through 17', '시', '9부터 17까지'],
    ['0 */15 * * * ?', 'Minutes', 'every 15', '분', '15마다'],
    ['0 0 12 1 * ?', 'Month', 'every', '월', '모든 값'],
    ['H 4 * * *', 'Minutes', 'hash-distributed value', '분', '해시로 분산된 값'],
  ])('explains %s in English and Korean', async (expression, enLabel, en, koLabel, ko) => {
    const meaning = async (path: string, toggle: string, label: string) => {
      const { user, unmount } = open({ expression, spec: 'auto' }, path);
      await user.click(screen.getByRole('button', { name: toggle }));
      const text = screen
        .getAllByText(label)
        .map((node) => node.parentElement!.children[2]?.textContent);
      unmount();
      return text;
    };
    expect(await meaning('/cron/', 'Field Breakdown', enLabel)).toContain(en);
    expect(await meaning('/ko-KR/cron/', '필드 분해', koLabel)).toContain(ko);
  });
});

describe('language and reset', () => {
  it('explains the schedule in the page language', () => {
    clock(Date.UTC(2026, 0, 15, 10, 7, 30));
    open({ expression: '0 12 * * 1-5', timezone: 'utc' }, '/ko-KR/cron/');
    expect(screen.getByText('12:00, 월요일부터 금요일까지')).toBeTruthy();
    expect(screen.getByText('2시간 후')).toBeTruthy();
  });

  it('restores the default expression', async () => {
    const { user } = open({ expression: '0 0 1 1 *', nextCount: 50 });
    expect(nextRuns()).toHaveLength(50);
    await user.click(screen.getByTitle('Reset Tool'));
    expect(expressionInput().value).toBe('*/5 * * * *');
    expect(nextRuns()).toHaveLength(10);
  });
});

describe('Quartz and AWS schedules', () => {
  // Thursday
  beforeEach(() => clock(Date.UTC(2026, 0, 15, 10, 7, 30)));
  afterEach(() => vi.unstubAllEnvs());

  it.each<[string, string, string[]]>([
    // expression, description, first runs without the seconds
    ['cron(0 12 * * ? *)', 'At 12:00', ['01-15 12:00', '01-16 12:00', '01-17 12:00']],
    ['cron(15 10 ? * MON-FRI *)', 'At 10:15, Monday through Friday', ['01-15 10:15', '01-16 10:15', '01-19 10:15']],
    ['cron(15 10 ? * 2-6 *)', 'At 10:15, Monday through Friday', ['01-15 10:15', '01-16 10:15', '01-19 10:15']],
    ['cron(0/10 8-17 ? * MON-FRI *)', 'Every 10 minutes, between 08:00 and 17:59, Monday through Friday', ['01-15 10:10', '01-15 10:20', '01-15 10:30']],
    ['cron(0 9 ? * 2#1 *)', 'At 09:00, on the first Monday of the month', ['02-02 09:00', '03-02 09:00', '04-06 09:00']],
    ['cron(0 9 1W * ? *)', 'At 09:00, on the first weekday of the month', ['02-02 09:00', '03-02 09:00', '04-01 09:00']],
    ['15 10 ? * MON-FRI *', 'At 10:15, Monday through Friday', ['01-15 10:15', '01-16 10:15', '01-19 10:15']],
    ['0 12 * * ? *', 'At 12:00', ['01-15 12:00', '01-16 12:00', '01-17 12:00']],
    ['0 0 12 ? * 1', 'At 12:00, only on Sunday', ['01-18 12:00', '01-25 12:00', '02-01 12:00']],
    ['0 0 12 ? * 2', 'At 12:00, only on Monday', ['01-19 12:00', '01-26 12:00', '02-02 12:00']],
    ['0 0 12 ? * 7', 'At 12:00, only on Saturday', ['01-17 12:00', '01-24 12:00', '01-31 12:00']],
    ['0 0 12 ? * L', 'At 12:00, only on Saturday', ['01-17 12:00', '01-24 12:00', '01-31 12:00']],
    ['0 0 12 ? * 6L', 'At 12:00, on the last Friday of the month', ['01-30 12:00', '02-27 12:00', '03-27 12:00']],
    ['0 0 12 ? * fri#3', 'At 12:00, on the third Friday of the month', ['01-16 12:00', '02-20 12:00', '03-20 12:00']],
    ['0 0 12 15W * ?', 'At 12:00, on the weekday nearest day 15 of the month', ['01-15 12:00', '02-16 12:00', '03-16 12:00']],
    ['0 0 12 31W * ?', 'At 12:00, on the weekday nearest day 31 of the month', ['01-30 12:00', '03-31 12:00', '05-29 12:00']],
    ['0 0 12 LW * ?', 'At 12:00, on the last weekday of the month', ['01-30 12:00', '02-27 12:00', '03-31 12:00']],
    ['0 0 12 L-3 * ?', 'At 12:00, 3 days before the last day of the month', ['01-28 12:00', '02-25 12:00', '03-28 12:00']],
    ['0 0 22-1 ? * SAT-SUN', 'Every hour, between 22:00 and 01:00, Saturday through Sunday', ['01-17 00:00', '01-17 01:00', '01-17 22:00']],
  ])('calculates %s', (expression, explanation, runs) => {
    open({ expression, timezone: 'utc' });
    expect(screen.queryByText('Cron parsing error')).toBeNull();
    expect(nextRuns()).toHaveLength(10);
    expect(nextRuns().slice(0, 3)).toEqual(runs.map((run) => `2026-${run}:00`));
    expect(description()).toBe(explanation);
  });

  it('stops after the last year of the schedule', () => {
    open({ expression: '0 0 12 1 1 ? 2030-2031', timezone: 'utc' });
    expect(nextRuns()).toEqual(['2030-01-01 12:00:00', '2031-01-01 12:00:00']);
  });

  it.each(['0 0 12 1 1 ? 2020', '0 0 12 30 2 ?', 'cron(0 12 1 1 ? 2025)'])(
    'says that %s never runs again',
    (expression) => {
      open({ expression, timezone: 'utc' });
      expect(screen.getByText('This schedule has no upcoming runs.')).toBeTruthy();
      expect(nextRuns()).toEqual([]);
    }
  );

  it.each([
    ['0 0 12 ? * 0', 'Invalid value "0" in the "Day of Week" field.'],
    ['0 0 24 * * ?', 'Invalid value "24" in the "Hours" field.'],
    ['0 0 12 1,15W * ?', 'Invalid value "1,15W" in the "Day of Month" field.'],
    ['0 0 12 ? * 2#1,6#3', 'Invalid value "2#1,6#3" in the "Day of Week" field.'],
    ['0 0 12 ? * 2#6', 'Invalid value "2#6" in the "Day of Week" field.'],
    ['0 0/0 12 * * ?', 'Invalid value "0/0" in the "Minutes" field.'],
    ['cron(0 12 1 * ? 1969)', 'Invalid value "1969" in the "Year" field.'],
  ])('names the wrong field of %s', (expression, message) => {
    open({ expression });
    expect(screen.getByText(message)).toBeTruthy();
    expect(nextRuns()).toEqual([]);
  });

  it.each([
    ['0 0 12 1 * MON', 'quartz'],
    ['0 0 12 ? * ?', 'auto'],
    ['cron(0 12 1 * MON *)', 'auto'],
  ])(
    'shows no runs for %s, which the scheduler rejects',
    (expression, spec) => {
      open({ expression, spec });
      expect(screen.getByText('Cron parsing error')).toBeTruthy();
      expect(screen.getByText(/^Must use \? in either/)).toBeTruthy();
      expect(nextRuns()).toEqual([]);
    }
  );

  it('explains why AWS needs a question mark', () => {
    const { unmount } = open({ expression: 'cron(0 12 * * * *)' });
    expect(screen.getByText(/^AWS EventBridge: Cannot use \* in both/)).toBeTruthy();
    unmount();
    open({ expression: 'cron(0 12 * * MON *)' });
    expect(screen.getByText(/^Must use \? in either/)).toBeTruthy();
  });

  it('keeps the local time of a Quartz schedule when the clocks change', async () => {
    vi.stubEnv('TZ', 'America/New_York');
    const { user } = open({
      expression: '0 0 12 * * ?',
      fromDateTime: '2026-03-07T00:00',
    });
    await user.click(screen.getByTitle('Copy as ISO'));
    expect((await navigator.clipboard.readText()).split('\n').slice(0, 3)).toEqual([
      '2026-03-07T17:00:00.000Z',
      '2026-03-08T16:00:00.000Z',
      '2026-03-09T16:00:00.000Z',
    ]);
  });

  it('shows the AWS form of a Quartz schedule', () => {
    open({ expression: '0 15 10 ? * 2-6' });
    expect(screen.getByText('cron(15 10 ? * 2-6 *)')).toBeTruthy();
  });
});

describe('start time in UTC', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each(['Asia/Seoul', 'America/New_York', 'UTC'])(
    'reads the "From" field as UTC in %s',
    (zone) => {
      vi.stubEnv('TZ', zone);
      open({ expression: '0 * * * *', timezone: 'utc', fromDateTime: '2030-06-01T08:30' });
      expect(nextRuns()[0]).toBe('2030-06-01 09:00:00');
    }
  );

  it('respects an offset in an older saved value and ignores a broken one', () => {
    clock(Date.UTC(2026, 0, 15, 10, 7, 30));
    const { unmount } = open({
      expression: '0 * * * *',
      timezone: 'utc',
      fromDateTime: '2030-06-01T08:30:00+09:00',
    });
    expect(nextRuns()[0]).toBe('2030-06-01 00:00:00');
    unmount();
    open({ expression: '0 * * * *', timezone: 'utc', fromDateTime: 'broken' });
    expect(nextRuns()[0]).toBe('2026-01-15 11:00:00');
  });
});

describe('Jenkins', () => {
  beforeEach(() => clock(Date.UTC(2026, 0, 15, 10, 7, 30)));

  it.each([
    ["cron('H 4 * * *')", 'H 4 * * *'],
    ["cron('@midnight')", 'H H(0-2) * * *'],
  ])('reads the Pipeline form %s', (expression, normalized) => {
    const { unmount } = open({ expression: normalized, spec: 'jenkins', timezone: 'utc' });
    const expected = nextRuns();
    expect(expected).toHaveLength(10);
    unmount();
    open({ expression, timezone: 'utc' });
    expect(screen.queryByText('Cron parsing error')).toBeNull();
    expect(screen.getByText('Spec: Jenkins')).toBeTruthy();
    expect(screen.getByText(normalized)).toBeTruthy();
    expect(nextRuns()).toEqual(expected);
  });

  it('keeps the hashed time when options change or the page opens again', async () => {
    const { user, unmount } = open({ expression: 'H H * * *', timezone: 'utc' });
    const first = nextRuns();
    await user.click(screen.getByRole('button', { name: / 10 items$/ }));
    await user.click(screen.getByRole('option', { name: '20 items' }));
    expect(nextRuns().slice(0, 10)).toEqual(first);
    unmount();
    open({ expression: 'H H * * *', timezone: 'utc' });
    expect(nextRuns()).toEqual(first);
  });

  it('describes the sample time and says that it is a sample', () => {
    open({ expression: 'H * * * *', timezone: 'utc' });
    const minute = Number(nextRuns()[0]!.slice(14, 16));
    expect(description()).toBe(`At ${minute} minutes past the hour`);
    expect(screen.getByText(/^Jenkins derives H from the job name/)).toBeTruthy();
    expect(screen.queryByText(/Short intervals/)).toBeNull();
  });

  it('has no sample note without H', () => {
    open({ expression: '0 4 * * *', spec: 'jenkins' });
    expect(screen.queryByText(/^Jenkins derives H/)).toBeNull();
  });

  it('spreads H/15 and H(0-29)/10 over the hour', () => {
    const minutes = () =>
      nextRuns().map((run) => Number(run!.slice(14, 16)));
    const { unmount } = open({ expression: 'H/15 * * * *', timezone: 'utc' });
    const quarter = [...new Set(minutes())].sort((a, b) => a - b);
    expect(quarter).toHaveLength(4);
    expect(quarter.map((m) => m - quarter[0])).toEqual([0, 15, 30, 45]);
    unmount();
    open({ expression: 'H(0-29)/10 * * * *', timezone: 'utc' });
    const half = [...new Set(minutes())].sort((a, b) => a - b);
    expect(half.map((m) => m - half[0])).toEqual([0, 10, 20]);
    expect(half[2]).toBeLessThan(30);
  });

  it('requires both the day of month and the day of week to match', () => {
    // Fridays that are the 13th
    open({ expression: '0 0 13 * 5', spec: 'jenkins', timezone: 'utc' });
    expect(nextRuns().slice(0, 3)).toEqual([
      '2026-02-13 00:00:00',
      '2026-03-13 00:00:00',
      '2026-11-13 00:00:00',
    ]);
    expect(screen.queryByText(/they use OR semantics/)).toBeNull();
  });

  it('expands macros to hashed times', () => {
    open({ expression: '@midnight', spec: 'jenkins', timezone: 'utc' });
    expect(screen.getByText('H H(0-2) * * *')).toBeTruthy();
    expect(Number(nextRuns()[0]!.slice(11, 13))).toBeLessThan(3);
  });

  it.each([
    ['H(0-70) * * * *', 'jenkins', 'Invalid value "H(0-70)" in the "Minutes" field.'],
    ['* * H/40 * *', 'jenkins', 'Invalid value "H/40" in the "Day of Month" field.'],
    ['5-1 * * * *', 'jenkins', 'Invalid value "5-1" in the "Minutes" field.'],
    ['H * * * *', 'unix', 'Invalid value "H" in the "Minutes" field.'],
  ])('rejects %s in %s', (expression, spec, message) => {
    open({ expression, spec });
    expect(screen.getByText(message)).toBeTruthy();
  });
});

describe('failed copies', () => {
  it('reports the failure and does not claim success', async () => {
    vi.spyOn(toast, 'error');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { user } = open({ expression: '0 0 * * *' });
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await user.click(screen.getByTitle('Copy as ISO'));
    expect(toast.error).toHaveBeenCalledWith('Unable to copy to clipboard.');
    expect(toast.success).not.toHaveBeenCalled();
  });
});
