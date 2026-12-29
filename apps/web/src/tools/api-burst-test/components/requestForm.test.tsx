import { fireEvent, render, screen } from '@testing-library/react';
import { useState, type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { LOCALE_STORAGE_KEY } from '@/lib/constants';
import { renderApp } from '@/test/renderApp';
import {
  createBurstHeaderItem,
  createBurstParamItem,
  DEFAULT_BURST_STATE,
  type BurstBody,
  type BurstHeaderItem,
  type BurstParamItem,
} from '../types';
import {
  AcknowledgmentModal,
  BodyEditor,
  HeadersEditor,
  LoadModeForm,
  ParamsEditor,
  PreflightWarning,
  RunControlBar,
  TabVisibilityWarning,
  UrlMethodInput,
  WarningBanner,
} from '.';

const change = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } });

describe('UrlMethodInput', () => {
  it('reports the chosen method and the typed URL', async () => {
    const onUrlChange = vi.fn();
    const onMethodChange = vi.fn();
    const { user } = renderApp(
      <UrlMethodInput url="" method="GET" onUrlChange={onUrlChange} onMethodChange={onMethodChange} />
    );
    await user.selectOptions(screen.getByRole('combobox'), 'DELETE');
    expect(onMethodChange).toHaveBeenCalledWith('DELETE');
    change(screen.getByRole('textbox'), 'https://a.test');
    expect(onUrlChange).toHaveBeenCalledWith('https://a.test');
  });

  // jsdom has no layout. Without min-w-0 an input never gets narrower than its default width
  it('lets the URL shrink with a narrow card', () => {
    renderApp(<UrlMethodInput url="" method="OPTIONS" onUrlChange={() => {}} onMethodChange={() => {}} />);
    expect([...screen.getByRole('textbox').classList]).toEqual(expect.arrayContaining(['flex-1', 'min-w-0']));
  });
});

describe('ParamsEditor', () => {
  function Harness({ initial, onChange, disabled }: {
    initial: BurstParamItem[]; onChange?: (items: BurstParamItem[]) => void; disabled?: boolean;
  }) {
    const [params, setParams] = useState(initial);
    return <ParamsEditor params={params} disabled={disabled} onChange={(next) => { setParams(next); onChange?.(next); }} />;
  }

  it('adds, edits, disables and removes parameters', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(<Harness initial={[createBurstParamItem('keep', '1')]} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Add Parameter' }));
    await user.type(screen.getAllByPlaceholderText('Key')[1], 'page');
    await user.type(screen.getAllByPlaceholderText('Value')[1], '2');
    await user.click(screen.getAllByRole('checkbox')[1]);
    expect(onChange.mock.lastCall![0]).toMatchObject([
      { key: 'keep', value: '1', enabled: true },
      { key: 'page', value: '2', enabled: false },
    ]);
    await user.click(screen.getAllByRole('button')[0]);
    expect(onChange.mock.lastCall![0]).toMatchObject([{ key: 'page' }]);
    expect(screen.queryByDisplayValue('keep')).toBeNull();
  });

  it('stops at 20 parameters', () => {
    renderApp(<Harness initial={Array.from({ length: 20 }, () => createBurstParamItem())} />);
    expect(screen.getByRole('button', { name: 'Add Parameter' })).toHaveProperty('disabled', true);
    expect(screen.getByText(/Maximum parameters reached \(20\)/)).toBeTruthy();
  });

  it('locks every control while disabled', () => {
    renderApp(<Harness disabled initial={[createBurstParamItem('a', 'b')]} />);
    const controls = [...screen.getAllByRole('button'), ...screen.getAllByRole('textbox'), screen.getByRole('checkbox')];
    expect(controls.every((c) => (c as HTMLInputElement).disabled)).toBe(true);
  });
});

describe('HeadersEditor', () => {
  function Harness({ initial, onChange }: { initial: BurstHeaderItem[]; onChange?: (items: BurstHeaderItem[]) => void }) {
    const [headers, setHeaders] = useState(initial);
    return <HeadersEditor headers={headers} onChange={(next) => { setHeaders(next); onChange?.(next); }} />;
  }

  it('adds, edits, disables and removes headers', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(<Harness initial={[createBurstHeaderItem('X-Keep', '1')]} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Add Header' }));
    change(screen.getAllByPlaceholderText('Header')[1], 'Accept');
    change(screen.getAllByPlaceholderText('Value')[1], 'text/html');
    await user.click(screen.getAllByRole('checkbox')[1]);
    expect(onChange.mock.lastCall![0]).toMatchObject([
      { key: 'X-Keep', value: '1', enabled: true },
      { key: 'Accept', value: 'text/html', enabled: false },
    ]);
    await user.click(screen.getAllByRole('button')[0]);
    expect(onChange.mock.lastCall![0]).toMatchObject([{ key: 'Accept' }]);
  });

  it('stops at 20 headers', () => {
    renderApp(<Harness initial={Array.from({ length: 20 }, () => createBurstHeaderItem())} />);
    expect(screen.getByRole('button', { name: 'Add Header' })).toHaveProperty('disabled', true);
    expect(screen.getByText(/Maximum headers reached \(20\)/)).toBeTruthy();
  });
});

describe('BodyEditor', () => {
  function Harness({ onChange }: { onChange: (body: BurstBody) => void }) {
    const [body, setBody] = useState<BurstBody>({ mode: 'raw', text: '' });
    return <BodyEditor methodSupportsBody body={body} onChange={(next) => { setBody(next); onChange(next); }} />;
  }

  it('keeps the text when the mode changes and explains each mode', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(<Harness onChange={onChange} />);
    expect(screen.getByText('Plain text body')).toBeTruthy();
    expect(screen.getByPlaceholderText('Request body...')).toBeTruthy();
    change(screen.getByRole('textbox'), 'a=1');
    await user.click(screen.getByRole('button', { name: 'JSON' }));
    expect(onChange).toHaveBeenLastCalledWith({ mode: 'json', text: 'a=1' });
    expect(screen.getByText(/auto sets Content-Type/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Form' }));
    expect(onChange).toHaveBeenLastCalledWith({ mode: 'form', text: 'a=1' });
    expect(screen.getByText(/URL-encoded form data/)).toBeTruthy();
  });

  it('offers no editor for methods without a body', () => {
    renderApp(<BodyEditor methodSupportsBody={false} body={{ mode: 'raw', text: '' }} onChange={() => {}} />);
    expect(screen.getByText(/not available for GET\/HEAD/)).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});

describe('LoadModeForm', () => {
  const setup = (overrides: Partial<ComponentProps<typeof LoadModeForm>> = {}) => {
    const { concurrency, useHttp2, loadMode, rateLimit, timeoutMs, bodyHandling } = DEFAULT_BURST_STATE;
    const callbacks = {
      onConcurrencyChange: vi.fn(),
      onHttp2Change: vi.fn(),
      onLoadModeChange: vi.fn(),
      onRateLimitChange: vi.fn(),
      onTimeoutChange: vi.fn(),
      onBodyHandlingChange: vi.fn(),
    };
    const view = renderApp(
      <LoadModeForm {...{ concurrency, useHttp2, loadMode, rateLimit, timeoutMs, bodyHandling }} {...callbacks} {...overrides} />
    );
    const warnings = () => [...view.container.querySelectorAll('.lucide-triangle-alert')];
    return { ...view, ...callbacks, warnings };
  };
  const duration = (durationMs: number) => ({ type: 'duration' as const, n: 100, durationMs });

  it('keeps typed concurrency between 1 and the HTTP/1.1 limit', () => {
    const { onConcurrencyChange } = setup();
    const [concurrency] = screen.getAllByRole('spinbutton');
    change(concurrency, '99');
    change(concurrency, '0');
    change(concurrency, '3');
    change(screen.getByRole('slider'), '2');
    expect(onConcurrencyChange.mock.calls).toEqual([[6], [1], [3], [2]]);
  });

  it('accepts whole numbers only for workers and requests', () => {
    const { onConcurrencyChange, onLoadModeChange } = setup();
    change(screen.getAllByRole('spinbutton')[0], '2.7');
    expect(onConcurrencyChange).toHaveBeenCalledWith(2);
    change(screen.getByDisplayValue('100'), '10.9');
    expect(onLoadModeChange).toHaveBeenCalledWith(expect.objectContaining({ n: 10 }));
  });

  it('names the concurrency limit in the language of the page', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'ko-KR');
    setup({ useHttp2: true });
    expect(screen.getByText('(최대: 50)')).toBeTruthy();
  });

  it('raises the concurrency limit with HTTP/2', () => {
    const { onConcurrencyChange } = setup({ useHttp2: true });
    expect(screen.getByText('(max: 50)')).toBeTruthy();
    change(screen.getAllByRole('spinbutton')[0], '99');
    expect(onConcurrencyChange).toHaveBeenCalledWith(50);
  });

  it('lowers concurrency when HTTP/2 is switched off', async () => {
    const { user, onHttp2Change, onConcurrencyChange } = setup({ useHttp2: true, concurrency: 30 });
    await user.click(screen.getByRole('switch', { checked: true }));
    expect(onHttp2Change).toHaveBeenCalledWith(false);
    expect(onConcurrencyChange).toHaveBeenCalledWith(6);
  });

  it('leaves concurrency alone when HTTP/2 is switched on', async () => {
    const { user, onHttp2Change, onConcurrencyChange } = setup();
    await user.click(screen.getByRole('switch', { checked: false }));
    expect(onHttp2Change).toHaveBeenCalledWith(true);
    expect(onConcurrencyChange).not.toHaveBeenCalled();
  });

  it('switches the load mode and keeps both values', async () => {
    const { user, onLoadModeChange } = setup();
    await user.click(screen.getByRole('button', { name: 'Duration' }));
    expect(onLoadModeChange).toHaveBeenLastCalledWith({ type: 'duration', n: 100, durationMs: 10_000 });
    await user.click(screen.getByRole('button', { name: 'Requests' }));
    expect(onLoadModeChange).toHaveBeenLastCalledWith({ type: 'requests', n: 100, durationMs: 10_000 });
  });

  it('keeps the request count between 1 and 10,000', () => {
    const { onLoadModeChange } = setup();
    const input = screen.getByDisplayValue('100');
    change(input, '50000');
    change(input, '-1');
    expect(onLoadModeChange.mock.calls.map(([mode]) => mode.n)).toEqual([10_000, 1]);
  });

  it('converts the duration from seconds and keeps it between 1 and 60', () => {
    const { onLoadModeChange } = setup({ loadMode: duration(15_000) });
    const input = screen.getByDisplayValue('15');
    ['20', '90', '0'].forEach((value) => change(input, value));
    expect(onLoadModeChange.mock.calls.map(([mode]) => mode.durationMs)).toEqual([20_000, 60_000, 1000]);
  });

  it('shows the rate only for limited modes and keeps it between 1 and 1000', async () => {
    const { user, onRateLimitChange, unmount } = setup();
    expect(screen.getAllByRole('spinbutton')).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Global' }));
    await user.click(screen.getByRole('button', { name: 'Per Worker' }));
    await user.click(screen.getByRole('button', { name: 'None' }));
    expect(onRateLimitChange.mock.calls.map(([limit]) => limit)).toEqual([
      { type: 'global', qps: 100 }, { type: 'perWorker', qps: 100 }, { type: 'none', qps: 100 },
    ]);
    unmount();

    const limited = setup({ rateLimit: { type: 'global', qps: 7 } });
    const input = screen.getByDisplayValue('7');
    ['5000', '0', '25'].forEach((value) => change(input, value));
    expect(limited.onRateLimitChange.mock.calls.map(([limit]) => limit.qps)).toEqual([1000, 1, 25]);
  });

  it('converts the timeout from seconds and keeps it between 0.1 and 60', () => {
    const { onTimeoutChange } = setup({ timeoutMs: 8000 });
    const input = screen.getByDisplayValue('8');
    ['2.5', '0', '300'].forEach((value) => change(input, value));
    expect(onTimeoutChange.mock.calls).toEqual([[2500], [100], [60_000]]);
  });

  it.each([
    ['cancel', 'Skip', /Skip body download entirely/],
    ['stream', 'Stream', /without text decoding/],
    ['full', 'Full', /Read and decode full body/],
  ] as const)('selects and explains the %s body mode', async (bodyHandling, label, description) => {
    const { user, onBodyHandlingChange } = setup({ bodyHandling });
    expect(screen.getByText(description)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: label }));
    expect(onBodyHandlingChange).toHaveBeenCalledWith(bodyHandling);
  });

  it('does not warn about moderate load', () => {
    expect(setup({ concurrency: 4, rateLimit: { type: 'global', qps: 100 } }).warnings()).toHaveLength(0);
  });

  it.each([
    ['concurrency', { concurrency: 6 }, /High concurrency/],
    ['request count', { concurrency: 1, loadMode: { type: 'requests' as const, n: 5000, durationMs: 1 } }, /Large number of requests/],
    ['duration', { concurrency: 1, loadMode: duration(45_000) }, /Long-duration test/],
    ['rate', { concurrency: 1, rateLimit: { type: 'perWorker' as const, qps: 500 } }, /High QPS/],
  ])('warns about a high %s', (_name, overrides, message) => {
    const { warnings } = setup(overrides);
    expect(warnings()).toHaveLength(1);
    // Without a mouse
    expect(screen.getByText(message)).toBeTruthy();
  });

  it('locks every control during a run', () => {
    setup({ disabled: true, rateLimit: { type: 'global', qps: 5 } });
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

describe('RunControlBar', () => {
  const setup = (overrides: Partial<ComponentProps<typeof RunControlBar>> = {}) => {
    const props = {
      isRunning: false,
      canRun: true,
      progress: null,
      loadMode: DEFAULT_BURST_STATE.loadMode,
      extensionStatus: 'not-installed' as const,
      includeCookies: false,
      onIncludeCookiesChange: vi.fn(),
      onRun: vi.fn(),
      onStop: vi.fn(),
      onExtensionRetry: vi.fn(),
      ...overrides,
    };
    return { props, ...renderApp(<RunControlBar {...props} />) };
  };
  const progress = {
    completedRequests: 1500, totalRequests: 6000, elapsedMs: 2500, durationMs: 10_000,
    currentRps: 600.04, isRunning: true, effectiveConcurrency: 1,
  };
  const barWidth = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[style*="width"]')!.style.width;

  it('starts a run, or refuses when it cannot', async () => {
    const { user, props, unmount } = setup();
    await user.click(screen.getByRole('button', { name: 'Run' }));
    expect(props.onRun).toHaveBeenCalledOnce();
    unmount();
    setup({ canRun: false });
    expect(screen.getByRole('button', { name: 'Run' })).toHaveProperty('disabled', true);
  });

  it('shows request progress and stops the run', async () => {
    const { user, props, container } = setup({ isRunning: true, progress });
    expect(screen.getByText('1,500 / 6,000')).toBeTruthy();
    expect(screen.getByText('(600.0 req/s)')).toBeTruthy();
    expect(barWidth(container)).toBe('25%');
    await user.click(screen.getByRole('button', { name: 'Stop' }));
    expect(props.onStop).toHaveBeenCalledOnce();
  });

  it('shows elapsed time for duration runs and never exceeds 100%', () => {
    const { container } = setup({
      isRunning: true,
      loadMode: { type: 'duration', n: 1, durationMs: 10_000 },
      progress: { ...progress, elapsedMs: 12_500 },
    });
    expect(screen.getByText('12.50s / 10.00s')).toBeTruthy();
    expect(barWidth(container)).toBe('100%');
  });

  it('starts with an empty bar before the first progress update', () => {
    expect(barWidth(setup({ isRunning: true }).container)).toBe('0%');
  });

  it('offers cookies only with a connected extension', async () => {
    const { unmount } = setup();
    expect(screen.queryByRole('checkbox')).toBeNull();
    unmount();
    const { user, props } = setup({ extensionStatus: 'connected' });
    await user.click(screen.getByRole('checkbox', { name: 'Cookies' }));
    expect(props.onIncludeCookiesChange).toHaveBeenCalledWith(true);
  });
});

describe('AcknowledgmentModal', () => {
  it('stays hidden until opened', () => {
    renderApp(<AcknowledgmentModal isOpen={false} onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.queryByText('Confirmation Required')).toBeNull();
  });

  it('needs both confirmations before the test can start', async () => {
    const onConfirm = vi.fn();
    const { user } = renderApp(<AcknowledgmentModal isOpen onConfirm={onConfirm} onCancel={() => {}} />);
    const confirm = screen.getByRole<HTMLButtonElement>('button', { name: 'I Understand, Run Test' });
    const permission = screen.getByRole('checkbox', { name: /I have permission/ });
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
    const { user } = renderApp(<AcknowledgmentModal isOpen onConfirm={() => {}} onCancel={onCancel} />);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe('PreflightWarning', () => {
  it('shows nothing for simple requests', () => {
    renderApp(<PreflightWarning state={DEFAULT_BURST_STATE} />);
    expect(screen.queryByText('CORS Preflight Warning')).toBeNull();
  });

  it('counts the triggers and lists them when expanded', async () => {
    const { user } = renderApp(<PreflightWarning state={{
      ...DEFAULT_BURST_STATE,
      method: 'PUT',
      headers: [
        createBurstHeaderItem('Authorization', 'x'),
        createBurstHeaderItem('X-Trace', '1'),
        createBurstHeaderItem('Content-Type', 'application/xml'),
      ],
    }} />);
    const toggle = screen.getByRole('button', { name: /CORS Preflight Warning/ });
    expect(toggle.textContent).toContain('4 settings');
    expect(screen.queryByRole('list')).toBeNull();
    await user.click(toggle);
    const items = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(items).toHaveLength(4);
    [/"PUT"/, /Authorization header/, /"X-Trace"/, /"application\/xml"/].forEach((text, i) => expect(items[i]).toMatch(text));
    await user.click(toggle);
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('is translated', async () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'ko-KR');
    const { user, unmount } = renderApp(<PreflightWarning state={{
      ...DEFAULT_BURST_STATE,
      method: 'PUT',
      headers: [createBurstHeaderItem('Content-Type', 'application/xml')],
    }} />);
    const toggle = screen.getByRole('button');
    expect(toggle.textContent).toContain('설정 2개가 preflight를 유발합니다');
    await user.click(toggle);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '•HTTP 메서드 "PUT"가 preflight를 유발합니다',
      '•Content-Type "application/xml"이 preflight를 유발합니다',
    ]);
    unmount();

    renderApp(<PreflightWarning state={{ ...DEFAULT_BURST_STATE, method: 'POST', body: { mode: 'json', text: '{}' } }} />);
    await user.click(screen.getByRole('button'));
    expect(screen.getByRole('listitem').textContent).toBe('•JSON 바디의 Content-Type "application/json"이 preflight를 유발합니다');
  });

  it('uses the singular for one trigger', () => {
    renderApp(<PreflightWarning state={{ ...DEFAULT_BURST_STATE, method: 'DELETE' }} />);
    expect(screen.getByRole('button').textContent).toMatch(/1 setting will/);
  });
});

describe('TabVisibilityWarning', () => {
  it('follows the tab visibility during a run', () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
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
  ])('says in %s that the test runs slower, not that it is paused', (locale, slower, paused) => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const { container } = renderApp(<TabVisibilityWarning isRunning />, `/${locale}/api-burst-test/`);
    expect(container.textContent).toMatch(slower);
    expect(container.textContent).not.toMatch(paused);
  });

  it('knows the tab became visible before the test started', () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const { rerender } = render(<I18nProvider><TabVisibilityWarning isRunning={false} /></I18nProvider>, { wrapper: MemoryRouter });
    visibility.mockReturnValue('visible');
    fireEvent(document, new Event('visibilitychange'));
    rerender(<I18nProvider><TabVisibilityWarning isRunning /></I18nProvider>);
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
    await first.user.click(screen.getByRole('button', { name: 'Minimize' }));
    await first.user.click(screen.getByRole('button', { name: 'Browser-Based Limitations' }));
    first.unmount();

    renderApp(<WarningBanner />);
    expect(screen.queryByText(/APIs you own/)).toBeNull();
    expect(screen.getByText(/max 6 connections .* up to 50/)).toBeTruthy();
  });
});
