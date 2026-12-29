import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { LOCALE_STORAGE_KEY } from '@/lib/constants';
import { createKeyValueItem } from '@/lib/http/editableRequest';
import { renderApp } from '@/test/renderApp';
import { DEFAULT_STATE } from '../state';
import type { ApiBurstTestState, BurstBody } from '../types';
import { AcknowledgmentModal } from './AcknowledgmentModal';
import { BodyEditor } from './BodyEditor';
import { LoadModeForm } from './LoadModeForm';
import { PreflightWarning } from './PreflightWarning';
import { TabVisibilityWarning } from './TabVisibilityWarning';
import { WarningBanner } from './WarningBanner';

const change = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });
const field = (name: string) =>
  screen.getByRole<HTMLInputElement>('spinbutton', { name });

describe('BodyEditor', () => {
  it('keeps the text when the mode changes and explains each mode', async () => {
    const onChange = vi.fn();
    function Example() {
      const [body, setBody] = useState<BurstBody>({ mode: 'raw', text: '' });
      return (
        <BodyEditor
          body={body}
          onChange={(next) => {
            setBody(next);
            onChange(next);
          }}
        />
      );
    }
    const { user } = renderApp(<Example />);
    expect(screen.getByText('Plain text body')).toBeTruthy();
    expect(screen.getByPlaceholderText('Request body...')).toBeTruthy();
    change(screen.getByRole('textbox', { name: 'Body' }), 'a=1');
    await user.click(screen.getByRole('button', { name: 'JSON' }));
    expect(onChange).toHaveBeenLastCalledWith({ mode: 'json', text: 'a=1' });
    expect(screen.getByText(/auto sets Content-Type/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Form' }));
    expect(onChange).toHaveBeenLastCalledWith({ mode: 'form', text: 'a=1' });
    expect(screen.getByText(/URL-encoded form data/)).toBeTruthy();
  });
});

describe('LoadModeForm', () => {
  const setup = (
    overrides: Partial<ApiBurstTestState> = {},
    props: { concurrencyError?: string; disabled?: boolean } = {}
  ) => {
    const onChange = vi.fn();
    const view = renderApp(
      <LoadModeForm
        state={{ ...DEFAULT_STATE, ...overrides }}
        onChange={onChange}
        {...props}
      />
    );
    return { ...view, onChange };
  };
  const duration = (durationMs: number) => ({
    type: 'duration' as const,
    n: 100,
    durationMs,
  });

  it('accepts 1 to 6 workers with HTTP/1.1 and names the limits', () => {
    const { onChange } = setup();
    for (const value of ['99', '0', '2.7', '6', '3']) {
      change(field('Concurrency'), value);
    }
    change(screen.getByRole('slider', { name: 'Concurrency' }), '2');
    expect(onChange.mock.calls).toEqual([
      [{ concurrency: 6 }],
      [{ concurrency: 3 }],
      [{ concurrency: 2 }],
    ]);
    change(field('Concurrency'), '7');
    fireEvent.blur(field('Concurrency'));
    expect(screen.getByText('Enter a whole number from 1 to 6.')).toBeTruthy();
  });

  it('names the concurrency limit in the language of the page', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'ko-KR');
    setup({ useHttp2: true });
    expect(screen.getByText('(최대: 50)')).toBeTruthy();
  });

  it('raises the concurrency limit with HTTP/2', () => {
    const { onChange } = setup({ useHttp2: true });
    expect(screen.getByText('(max: 50)')).toBeTruthy();
    change(field('Concurrency'), '51');
    change(field('Concurrency'), '50');
    expect(onChange.mock.calls).toEqual([[{ concurrency: 50 }]]);
  });

  it('lowers concurrency together with HTTP/2, in one change', async () => {
    const { user, onChange } = setup({ useHttp2: true, concurrency: 30 });
    await user.click(screen.getByRole('switch', { checked: true }));
    expect(onChange.mock.calls).toEqual([
      [{ useHttp2: false, concurrency: 6 }],
    ]);
  });

  it('leaves concurrency alone when HTTP/2 is switched on', async () => {
    const { user, onChange } = setup();
    await user.click(screen.getByRole('switch', { checked: false }));
    expect(onChange.mock.calls).toEqual([[{ useHttp2: true, concurrency: 5 }]]);
  });

  it('switches the load mode and keeps both values', async () => {
    const { user, onChange, unmount } = setup();
    expect(screen.getByText(/fixed number of total requests/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Duration' }));
    expect(onChange).toHaveBeenLastCalledWith({ loadMode: duration(10_000) });
    unmount();
    const other = setup({ loadMode: duration(10_000) });
    expect(screen.getByText(/continuously for a fixed duration/)).toBeTruthy();
    await other.user.click(screen.getByRole('button', { name: 'Requests' }));
    expect(other.onChange).toHaveBeenLastCalledWith({
      loadMode: { type: 'requests', n: 100, durationMs: 10_000 },
    });
  });

  it('accepts 1 to 10,000 whole requests', () => {
    const { onChange } = setup();
    for (const value of ['10001', '-1', '10.9', '10000', '1']) {
      change(field('Total Requests'), value);
    }
    expect(onChange.mock.calls.map(([part]) => part.loadMode.n)).toEqual([
      10_000, 1,
    ]);
    expect(screen.getByText('Max: 10,000')).toBeTruthy();
  });

  it('converts the duration from seconds and accepts 1 to 60', () => {
    const { onChange } = setup({ loadMode: duration(15_000) });
    const input = field('Duration (sec)');
    expect(input.value).toBe('15');
    for (const value of ['20', '61', '0', '1.5']) change(input, value);
    expect(
      onChange.mock.calls.map(([part]) => part.loadMode.durationMs)
    ).toEqual([20_000, 1500]);
  });

  it('shows the rate only for limited modes and accepts 1 to 1000', async () => {
    const { user, onChange, unmount } = setup();
    expect(screen.getByText(/as fast as possible/)).toBeTruthy();
    expect(screen.queryByLabelText('Rate Limit (req/s)')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Global' }));
    await user.click(screen.getByRole('button', { name: 'Per Worker' }));
    expect(onChange.mock.calls).toEqual([
      [{ rateLimit: { type: 'global', qps: 100 } }],
      [{ rateLimit: { type: 'perWorker', qps: 100 } }],
    ]);
    unmount();

    const limited = setup({ rateLimit: { type: 'global', qps: 7 } });
    expect(screen.getByText(/across all workers/)).toBeTruthy();
    for (const value of ['1001', '0', '1000', '25']) {
      change(field('Rate Limit (req/s)'), value);
    }
    expect(
      limited.onChange.mock.calls.map(([part]) => part.rateLimit.qps)
    ).toEqual([1000, 25]);
  });

  it('converts the timeout from seconds and accepts 0.1 to 60', () => {
    const { onChange } = setup({ timeoutMs: 8000 });
    const input = screen.getByDisplayValue('8');
    for (const value of ['2.5', '0', '300', '0.1']) change(input, value);
    expect(onChange.mock.calls).toEqual([
      [{ timeoutMs: 2500 }],
      [{ timeoutMs: 100 }],
    ]);
  });

  it.each([
    ['cancel', 'Skip', /Skip body download entirely/],
    ['stream', 'Stream', /without text decoding/],
    ['full', 'Full', /Read and decode full body/],
  ] as const)(
    'selects and explains the %s body mode',
    async (bodyHandling, label, description) => {
      const { user, onChange } = setup({ bodyHandling });
      expect(screen.getByText(description)).toBeTruthy();
      await user.click(screen.getByRole('button', { name: label }));
      expect(onChange).toHaveBeenCalledWith({ bodyHandling });
    }
  );

  const WARNINGS =
    /High concurrency|Large number of requests|Long-duration test|High QPS/;

  it('does not warn about moderate load', () => {
    setup({ concurrency: 4, rateLimit: { type: 'global', qps: 100 } });
    expect(screen.queryByText(WARNINGS)).toBeNull();
  });

  it.each([
    ['concurrency', { concurrency: 5 }, /High concurrency/],
    [
      'concurrency with HTTP/2',
      { concurrency: 31, useHttp2: true },
      /High concurrency/,
    ],
    [
      'request count',
      {
        concurrency: 1,
        loadMode: { type: 'requests' as const, n: 1001, durationMs: 1 },
      },
      /Large number of requests/,
    ],
    [
      'duration',
      { concurrency: 1, loadMode: duration(30_001) },
      /Long-duration test/,
    ],
    [
      'rate',
      { concurrency: 1, rateLimit: { type: 'perWorker' as const, qps: 101 } },
      /High QPS/,
    ],
  ])('warns about a high %s', (_name, overrides, message) => {
    setup(overrides);
    expect(screen.getByText(WARNINGS).textContent).toMatch(message);
  });

  it('shows what is wrong with the number of workers at its field', () => {
    setup({}, { concurrencyError: 'Too many' });
    expect(field('Concurrency').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Too many')).toBeTruthy();
  });

  it('locks every control during a run', () => {
    setup({ rateLimit: { type: 'global', qps: 5 } }, { disabled: true });
    // Help stays readable
    const help = screen.getAllByRole('button', { name: /^Help / });
    const controls = ['spinbutton', 'slider', 'switch', 'button']
      .flatMap((role) => screen.getAllByRole(role))
      .filter((control) => !help.includes(control));
    // 4 numbers, a slider, a switch and 8 buttons
    expect(controls).toHaveLength(14);
    expect(controls.every((c) => (c as HTMLButtonElement).disabled)).toBe(true);
  });
});

describe('AcknowledgmentModal', () => {
  it('needs both confirmations before the test can start', async () => {
    const onConfirm = vi.fn();
    const { user } = renderApp(
      <AcknowledgmentModal onConfirm={onConfirm} onCancel={() => {}} />
    );
    const confirm = screen.getByRole<HTMLButtonElement>('button', {
      name: 'I Understand, Run Test',
    });
    const permission = screen.getByRole('checkbox', {
      name: /I have permission/,
    });
    await user.click(permission);
    expect(confirm.disabled).toBe(true);
    await user.click(screen.getByRole('checkbox', { name: /my IP address/ }));
    expect(confirm.disabled).toBe(false);
    await user.click(permission);
    expect(confirm.disabled).toBe(true);
    await user.click(permission);
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('cancels from the button', async () => {
    const onCancel = vi.fn();
    const { user } = renderApp(
      <AcknowledgmentModal onConfirm={() => {}} onCancel={onCancel} />
    );
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe('PreflightWarning', () => {
  const show = (state: Partial<ApiBurstTestState>) =>
    renderApp(<PreflightWarning state={{ ...DEFAULT_STATE, ...state }} />);

  it('shows nothing for simple requests', () => {
    show({});
    expect(screen.queryByText('CORS Preflight Warning')).toBeNull();
  });

  it('counts the triggers and lists them when expanded', async () => {
    const { user } = show({
      method: 'PUT',
      headers: [
        createKeyValueItem('Authorization', 'x'),
        createKeyValueItem('X-Trace', '1'),
        createKeyValueItem('Content-Type', 'application/xml'),
      ],
    });
    const toggle = screen.getByRole('button', {
      name: 'CORS Preflight Warning 4 settings will trigger preflight',
    });
    expect(screen.queryByRole('list')).toBeNull();
    await user.click(toggle);
    const items = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(items).toHaveLength(4);
    [/"PUT"/, /Authorization header/, /"X-Trace"/, /"application\/xml"/].forEach(
      (text, i) => expect(items[i]).toMatch(text)
    );
    await user.click(toggle);
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('is translated', async () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'ko-KR');
    const { user, unmount } = show({
      method: 'PUT',
      headers: [createKeyValueItem('Content-Type', 'application/xml')],
    });
    const toggle = screen.getByRole('button');
    expect(toggle.textContent).toContain('설정 2개가 preflight를 유발합니다');
    await user.click(toggle);
    expect(
      screen.getAllByRole('listitem').map((li) => li.textContent)
    ).toEqual([
      'HTTP 메서드 "PUT"가 preflight를 유발합니다',
      'Content-Type "application/xml"이 preflight를 유발합니다',
    ]);
    unmount();

    show({ method: 'POST', body: { mode: 'json', text: '{}' } });
    await user.click(screen.getByRole('button'));
    expect(screen.getByRole('listitem').textContent).toBe(
      'JSON 바디의 Content-Type "application/json"이 preflight를 유발합니다'
    );
  });

  it('uses the singular for one trigger', () => {
    show({ method: 'DELETE' });
    expect(screen.getByRole('button').textContent).toMatch(/1 setting will/);
  });
});

describe('TabVisibilityWarning', () => {
  it('follows the tab visibility during a run', () => {
    const visibility = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('visible');
    renderApp(<TabVisibilityWarning isRunning />);
    expect(screen.queryByText(/tab is hidden/)).toBeNull();
    visibility.mockReturnValue('hidden');
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.getByText(/tab is hidden/)).toBeTruthy();
    visibility.mockReturnValue('visible');
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.queryByText(/tab is hidden/)).toBeNull();
  });

  it.each([
    ['en-US', /slower/, /paused/i],
    ['ko-KR', /느리게/, /일시정지|중지/],
    ['ja-JP', /遅く/, /停止/],
    ['zh-CN', /变慢/, /暂停|停止/],
    ['es-ES', /más lento/, /pausad/i],
  ])(
    'says in %s that the test runs slower, not that it is paused',
    (locale, slower, paused) => {
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      const { container } = renderApp(
        <TabVisibilityWarning isRunning />,
        `/${locale}/api-burst-test/`
      );
      expect(container.textContent).toMatch(slower);
      expect(container.textContent).not.toMatch(paused);
    }
  );

  it('knows the tab became visible before the test started', () => {
    const visibility = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('hidden');
    const show = (isRunning: boolean) => (
      <I18nProvider>
        <TabVisibilityWarning isRunning={isRunning} />
      </I18nProvider>
    );
    const { rerender } = render(show(false), { wrapper: MemoryRouter });
    visibility.mockReturnValue('visible');
    fireEvent(document, new Event('visibilitychange'));
    rerender(show(true));
    expect(screen.queryByText(/tab is hidden/)).toBeNull();
  });

  it('stays silent when no test is running', () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    renderApp(<TabVisibilityWarning isRunning={false} />);
    expect(screen.queryByText(/tab is hidden/)).toBeNull();
  });
});

describe('WarningBanner', () => {
  it('opens the responsible use notice first and remembers the choices', async () => {
    const first = renderApp(<WarningBanner />);
    expect(screen.getByText(/APIs you own/)).toBeTruthy();
    expect(screen.queryByText(/HTTP\/1.1: max 6 connections/)).toBeNull();
    await first.user.click(
      screen.getByRole('button', { name: 'Responsible Use Notice' })
    );
    await first.user.click(
      screen.getByRole('button', { name: 'Browser-Based Limitations' })
    );
    first.unmount();

    renderApp(<WarningBanner />);
    expect(screen.queryByText(/APIs you own/)).toBeNull();
    expect(screen.getByText(/max 6 connections .* up to 50/)).toBeTruthy();
  });
});
