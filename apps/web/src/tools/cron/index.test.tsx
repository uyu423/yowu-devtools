import { fireEvent, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildToolStateKey } from '@/lib/storageKeys';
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
  screen.queryByText('Human readable')?.nextElementSibling?.textContent ?? null;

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
    expect(screen.getByText('in about 2 hours')).toBeTruthy();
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
    await user.click(screen.getByRole('button', { name: '10 items' }));
    await user.click(screen.getByRole('option', { name: '20 items' }));
    expect(nextRuns()).toHaveLength(20);
    const before = JSON.parse(
      localStorage.getItem(buildToolStateKey('cron'))!
    ).state;
    expect(before).toMatchObject({ nextCount: 20, timezone: 'local' });

    await user.click(screen.getByRole('button', { name: 'Local' }));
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
    await user.click(screen.getByRole('button', { name: from }));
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
    await user.click(toggle);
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

describe('language and reset', () => {
  it('explains the schedule in the page language', () => {
    clock(Date.UTC(2026, 0, 15, 10, 7, 30));
    open({ expression: '0 12 * * 1-5', timezone: 'utc' }, '/ko-KR/cron/');
    expect(screen.getByText('12:00, 월요일부터 금요일까지')).toBeTruthy();
    expect(screen.getByText('약 2시간 후')).toBeTruthy();
  });

  it('restores the default expression', async () => {
    const { user } = open({ expression: '0 0 1 1 *', nextCount: 50 });
    expect(nextRuns()).toHaveLength(50);
    await user.click(screen.getByTitle('Reset Tool'));
    expect(expressionInput().value).toBe('*/5 * * * *');
    expect(nextRuns()).toHaveLength(10);
  });
});
