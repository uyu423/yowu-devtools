import { act, fireEvent, screen, within } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCALE_STORAGE_KEY } from '@/lib/constants';
import { renderApp } from '@/test/renderApp';
import { createEmptyErrorBreakdown } from '../core';
import {
  createBurstHeaderItem,
  createBurstParamItem,
  DEFAULT_BURST_STATE,
  type ApiBurstTestState,
  type BurstTestResults,
  type NetworkTimingInfo as Timing,
} from '../types';
import {
  DetailedSummary,
  ErrorsTable,
  ExportButtons,
  LatencyDistribution,
  LatencyHistogram,
  NetworkTimingInfo,
  StatusCodeChart,
  SummaryCards,
  TimeSeriesChart,
} from '.';

const results: BurstTestResults = {
  totalRequests: 2000,
  successRequests: 1900,
  failedRequests: 100,
  totalTimeMs: 4000,
  rps: 500,
  peakRps: 612.345,
  totalDataBytes: 3_072_000,
  avgSizeBytes: 1536,
  startTime: new Date(2026, 0, 2, 9, 8, 7).getTime(),
  endTime: new Date(2026, 0, 2, 9, 8, 11).getTime(),
  latency: { avg: 120, min: 15, max: 2500, p50: 100, p90: 300, p95: 450, p99: 1200 },
  networkTiming: { protocol: null, hasTimingAllowOrigin: false, avgNetworkLatencyMs: null, avgStalledMs: null, sampleCount: 0 },
  histogramBuckets: [],
  timeSeries: [],
  statusCodes: { 200: 1900, 500: 60, 404: 40 },
  errors: { ...createEmptyErrorBreakdown(), http4xx: 40, http5xx: 60 },
};
const empty: BurstTestResults = {
  ...results, totalRequests: 0, successRequests: 0, failedRequests: 0, rps: 0, peakRps: 0,
};
/** Text of the smallest block that holds the label and its value */
const blockOf = (label: string, levels = 1) => {
  let node: HTMLElement = screen.getByText(label);
  for (let i = 0; i < levels; i++) node = node.parentElement!;
  return node.textContent;
};

it('shows the units and limits in the language of the page', () => {
  const KO = '/ko-KR/api-burst-test/';
  const cards = renderApp(<SummaryCards results={results} />, KO);
  expect(cards.container.textContent).toContain('500.00/초');
  cards.unmount();
  const noCards = renderApp(<SummaryCards results={null} />, KO);
  expect(noCards.container.textContent).toContain('—/초');
  noCards.unmount();
  const latency = renderApp(<LatencyDistribution latency={results.latency} />, KO);
  expect(blockOf('50%')).toBe('50%100ms 이내');
  latency.unmount();
  const point = { timestamp: 1000, rps: 40, avgLatencyMs: 1, errorCount: 0 };
  renderApp(<TimeSeriesChart data={[point, { ...point, timestamp: 2000 }]} metric="rps" />, KO);
  expect(screen.getByText(/^최대: 40/)).toBeTruthy();
});

describe('SummaryCards', () => {
  it('shows totals, throughput, p95 and the error rate', () => {
    renderApp(<SummaryCards results={results} />);
    expect(blockOf('Total', 2)).toBe('Total2,000');
    expect(blockOf('RPS', 2)).toBe('RPS500.00/sec');
    expect(blockOf('p95', 2)).toBe('p95450ms');
    expect(blockOf('Errors', 2)).toBe('Errors5.0%');
  });

  it('shows placeholders before the first run', () => {
    renderApp(<SummaryCards results={null} />);
    expect(screen.getAllByText('—')).toHaveLength(4);
  });

  it('shows a zero error rate when nothing was sent, and keeps long values', () => {
    renderApp(<SummaryCards results={{ ...empty, rps: 12_345.678, latency: { ...results.latency, p95: 92_500 } }} />);
    expect(blockOf('Errors', 2)).toBe('Errors0.0%');
    expect(screen.getByText('12345.68')).toBeTruthy();
    expect(screen.getByText('1m 32.5s')).toBeTruthy();
  });

  it('shows very large throughput completely', () => {
    renderApp(<SummaryCards results={{ ...results, rps: 1_234_567.5 }} />);
    expect(screen.getByText('1234567.50')).toBeTruthy();
  });

  // jsdom has no layout, so this checks the rules that decide it
  it.each([['results', results], ['placeholders', null]])('fits %s to the column without cutting them off', (_name, value) => {
    const { container } = renderApp(<SummaryCards results={value} />);
    const classes = [...container.querySelectorAll('[class]')].flatMap((node) => [...node.classList]);
    expect(classes.filter((name) => /^(truncate|overflow-hidden|whitespace-nowrap)$/.test(name))).toEqual([]);
    // The width of the window says nothing about the width of the column
    expect(classes.filter((name) => /^(sm|md|lg|xl|2xl):/.test(name))).toEqual([]);
    expect(classes.filter((name) => name.includes('auto-fit'))).toHaveLength(3);
  });
});

describe('DetailedSummary', () => {
  it('shows timing, throughput, data and success rates', () => {
    renderApp(<DetailedSummary results={results} />);
    expect(blockOf('Start:')).toMatch(/09:08:07/);
    expect(blockOf('End:')).toMatch(/09:08:11/);
    expect(blockOf('Total Time')).toBe('Total Time4.00s');
    expect(blockOf('Fastest')).toBe('Fastest15ms');
    expect(blockOf('Slowest')).toBe('Slowest2.50s');
    expect(blockOf('Average')).toBe('Average120ms');
    expect(blockOf('Avg RPS')).toBe('Avg RPS500.00req/s');
    expect(blockOf('Peak RPS')).toMatch(/612\.3[45]req\/s/);
    expect(blockOf('Total Data')).toBe('Total Data2.93 MB'); // 3,072,000 / 1,048,576
    expect(blockOf('Success / Failure')).toBe('Success / Failure1,900 / 100(95.0% / 5.0%)');
  });

  it('avoids dividing by zero when nothing was sent', () => {
    renderApp(<DetailedSummary results={empty} />);
    expect(blockOf('Success / Failure')).toBe('Success / Failure0 / 0(0.0% / 0.0%)');
  });
});

describe('LatencyDistribution', () => {
  it('shows average, extremes and the measured percentiles', () => {
    renderApp(<LatencyDistribution latency={results.latency} />);
    expect(blockOf('Average')).toBe('Average120ms');
    expect(blockOf('Fastest')).toBe('Fastest15ms');
    expect(blockOf('Slowest')).toBe('Slowest2.50s');
    expect(blockOf('50%')).toBe('50%in 100ms');
    expect(blockOf('90%')).toBe('90%in 300ms');
    expect(blockOf('95%')).toBe('95%in 450ms');
    expect(blockOf('99%')).toBe('99%in 1.20s');
  });

  it('shows lower percentiles only when they were measured', () => {
    const { unmount } = renderApp(<LatencyDistribution latency={{ ...results.latency, p10: 20, p25: 45, p75: 180 }} />);
    expect(blockOf('10%')).toBe('10%in 20ms');
    expect(blockOf('25%')).toBe('25%in 45ms');
    expect(blockOf('75%')).toBe('75%in 180ms');
    unmount();
    renderApp(<LatencyDistribution latency={results.latency} />);
    ['10%', '25%', '75%'].forEach((label) => expect(screen.queryByText(label)).toBeNull());
  });

  it('says when there is no data', () => {
    renderApp(<LatencyDistribution latency={null} />);
    expect(screen.getByText('No data available')).toBeTruthy();
  });
});

describe('LatencyHistogram', () => {
  const bucket = (label: string, count: number) => ({ label, count, rangeStart: 0, rangeEnd: 1 });

  it('scales bars to the largest bucket', () => {
    renderApp(<LatencyHistogram buckets={[bucket('0.010s', 20), bucket('0.020s', 5)]} />);
    expect(blockOf('0.010s')).toBe(`0.010s[20]${'■'.repeat(40)}`);
    expect(blockOf('0.020s')).toBe(`0.020s[5]${'■'.repeat(10)}`);
  });

  it('draws no bar for an empty bucket and at least one for a filled one', () => {
    renderApp(<LatencyHistogram buckets={[bucket('0.010s', 1000), bucket('0.020s', 1), bucket('0.030s', 0)]} />);
    expect(blockOf('0.020s')).toBe('0.020s[1]■');
    expect(blockOf('0.030s')).toBe('0.030s[0]');
  });

  it('scales bars to a given maximum', () => {
    renderApp(<LatencyHistogram maxCount={80} buckets={[bucket('0.010s', 20)]} />);
    expect(blockOf('0.010s')).toBe(`0.010s[20]${'■'.repeat(10)}`);
  });

  // jsdom has no layout, so this checks the rules that decide it
  it('keeps the bars inside the column and in proportion when it is narrow', () => {
    renderApp(<LatencyHistogram buckets={[bucket('0.010s', 20), bucket('0.020s', 5), bucket('0.030s', 0)]} />);
    const bars = ['0.010s', '0.020s', '0.030s'].map((label) => screen.getByText(label).parentElement!.lastElementChild!);
    bars.forEach((track) => expect([...track.classList]).toEqual(expect.arrayContaining(['flex-1', 'min-w-0'])));
    const fills = bars.map((track) => track.firstElementChild as HTMLElement | null);
    expect(fills.map((fill) => fill?.style.width)).toEqual(['100%', '25%', undefined]);
    expect([...fills[0]!.classList]).toEqual(expect.arrayContaining(['overflow-hidden', 'whitespace-nowrap']));
  });

  it('says when there is no data', () => {
    renderApp(<LatencyHistogram buckets={[]} />);
    expect(screen.getByText('No data available')).toBeTruthy();
  });
});

describe('StatusCodeChart', () => {
  it('lists codes in ascending order with their share', () => {
    renderApp(<StatusCodeChart statusCodes={{ 503: 100, 200: 1500, 404: 200, 301: 150, 101: 50 }} />);
    expect(screen.getAllByText(/^\[\d+\]$/).map((el) => el.textContent)).toEqual(['[101]', '[200]', '[301]', '[404]', '[503]']);
    expect(blockOf('[200]', 2)).toBe('[200]1,500 (75.0%)');
    expect(blockOf('[101]', 2)).toBe('[101]50 (2.5%)');
    expect(screen.getByTitle('404: 200 (10.0%)').style.width).toBe('10%');
  });

  it('says when no response arrived', () => {
    renderApp(<StatusCodeChart statusCodes={{}} />);
    expect(screen.getByText('No data available')).toBeTruthy();
  });
});

describe('ErrorsTable', () => {
  const rows = () => screen.getAllByRole('row').slice(1).map((row) =>
    within(row).getAllByRole('cell').map((cell) => cell.textContent));

  it('lists only the errors that occurred, with their share of all requests', () => {
    renderApp(<ErrorsTable errors={{ ...createEmptyErrorBreakdown(), timeout: 1, cors: 1500 }} totalRequests={3000} />);
    expect(rows()).toEqual([
      ['Timeout', '1', '0.03%'],
      ['CORS Blocked', '1,500', '50.00%'],
      ['Total', '1,501', '50.03%'],
    ]);
  });

  it('does not divide by a missing total', () => {
    renderApp(<ErrorsTable errors={{ ...createEmptyErrorBreakdown(), network: 2 }} totalRequests={0} />);
    expect(rows()).toEqual([['Network Error', '2', '0.00%'], ['Total', '2', '0.00%']]);
  });

  it('confirms a run without errors', () => {
    renderApp(<ErrorsTable errors={createEmptyErrorBreakdown()} totalRequests={5} />);
    expect(screen.getByText(/No errors occurred/)).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('says when there is no data', () => {
    renderApp(<ErrorsTable errors={null} totalRequests={0} />);
    expect(screen.getByText('No data available')).toBeTruthy();
  });
});

describe('TimeSeriesChart', () => {
  const point = (timestamp: number, rps: number) => ({ timestamp, rps, avgLatencyMs: rps * 1.25, errorCount: rps / 10 });
  const data = [point(1000, 10), point(2000, 20), point(65_000, 40)];
  const circles = (container: HTMLElement) => [...container.querySelectorAll('circle')]
    .map((c) => [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]);

  it('plots the points against the maximum and labels the time axis', () => {
    const { container } = renderApp(<TimeSeriesChart data={data} metric="rps" height={140} />);
    expect(screen.getByText('RPS Over Time')).toBeTruthy();
    expect(screen.getByText('Max: 40req/s')).toBeTruthy();
    ['00:01', '00:02', '01:05'].forEach((label) => expect(screen.getByText(label)).toBeTruthy());
    // Plot area: x from 5 to 95, y from 105 (zero) up to 5 (maximum)
    expect(circles(container)).toEqual([[5, 80], [50, 55], [95, 5]]);
    expect(container.querySelector('polyline')!.getAttribute('points')).toBe('5,80 50,55 95,5');
  });

  it.each([
    ['latency', 'Latency Over Time', 'Max: 50.0ms'],
    ['errors', 'Errors Over Time', 'Max: 4'],
  ] as const)('shows the %s maximum in its unit', (metric, title, max) => {
    renderApp(<TimeSeriesChart data={data} metric={metric} />);
    expect(screen.getByText(title)).toBeTruthy();
    expect(screen.getByText(max)).toBeTruthy();
  });

  it('labels only start and end for two points', () => {
    renderApp(<TimeSeriesChart data={data.slice(0, 2)} metric="rps" />);
    expect(screen.getAllByText(/^\d\d:\d\d$/).map((el) => el.textContent)).toEqual(['00:01', '00:02']);
  });

  it('drops the dots but keeps the line for long runs', () => {
    const long = Array.from({ length: 21 }, (_, i) => point(i * 1000, i));
    const { container } = renderApp(<TimeSeriesChart data={long} metric="rps" />);
    expect(circles(container)).toHaveLength(0);
    expect(container.querySelector('polyline')!.getAttribute('points')!.split(' ')).toHaveLength(21);
  });

  it('skips seconds without a response in the latency graph only', () => {
    const gap = [point(1000, 10), { timestamp: 2000, rps: 0, avgLatencyMs: null, errorCount: 0 }, point(3000, 20)];
    const latency = renderApp(<TimeSeriesChart data={gap} metric="latency" />);
    expect(circles(latency.container)).toHaveLength(2);
    latency.unmount();
    expect(circles(renderApp(<TimeSeriesChart data={gap} metric="rps" />).container)).toHaveLength(3);
  });

  it('says when there is no data', () => {
    renderApp(<TimeSeriesChart data={[]} metric="errors" />);
    expect(screen.getByText('Errors Over Time')).toBeTruthy();
    expect(screen.getByText('No data available')).toBeTruthy();
  });
});

describe('NetworkTimingInfo', () => {
  const show = (timing: Partial<Timing>) => renderApp(
    <NetworkTimingInfo networkTiming={{ ...results.networkTiming, ...timing }} toolLatency={results.latency} />
  );

  it('explains missing timing data', () => {
    show({});
    expect(screen.getByText('Network timing unavailable')).toBeTruthy();
    expect(screen.queryByText(/Timing Samples/)).toBeNull();
  });

  it('compares tool latency with network and queue time', () => {
    show({ protocol: 'h2', hasTimingAllowOrigin: true, avgNetworkLatencyMs: 80, avgStalledMs: 40, sampleCount: 12 });
    expect(screen.getByText('HTTP/2')).toBeTruthy();
    expect(blockOf('Tool Latency', 2)).toBe('Tool Latency120ms');
    expect(blockOf('Avg Network Latency', 2)).toBe('Avg Network Latency80ms');
    expect(blockOf('Avg Queued Time', 2)).toContain('40ms');
    expect(screen.getByText('High queue time')).toBeTruthy();
    expect(screen.getByText(/Timing Samples/).textContent).toBe('Timing Samples: 12');
  });

  it('marks limited data and does not flag short queues', () => {
    show({ avgStalledMs: 10, sampleCount: 3 });
    expect(screen.getByText('Unknown')).toBeTruthy();
    expect(screen.getByText('10ms')).toBeTruthy();
    expect(screen.queryByText('High queue time')).toBeNull();
    expect(screen.getByText(/missing Timing-Allow-Origin/)).toBeTruthy();
  });

  it('is translated', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'ko-KR');
    show({ avgStalledMs: 40, sampleCount: 3 });
    expect(screen.getByText('대기 시간이 깁니다')).toBeTruthy();
    expect(screen.getByText(/Timing-Allow-Origin 없음/)).toBeTruthy();
    expect(screen.queryByText(/High queue time|limited data/)).toBeNull();
  });

  it.each([['http/1.1', 'HTTP/1.1'], ['H3', 'HTTP/3'], ['spdy', 'SPDY']])('names the protocol %s as %s', (protocol, name) => {
    show({ protocol });
    expect(screen.getByText(name)).toBeTruthy();
  });
});

describe('ExportButtons', () => {
  const setup = (state: Partial<ApiBurstTestState> = {}, value: BurstTestResults | null = results) => {
    const view = renderApp(
      <ExportButtons results={value} state={{ ...DEFAULT_BURST_STATE, url: 'https://a.test/x', ...state }} />
    );
    const [hey, summary] = screen.getAllByRole<HTMLButtonElement>('button');
    return { ...view, hey, summary };
  };
  const heyCommand = async (state: Partial<ApiBurstTestState>) => {
    const { user, hey, unmount } = setup(state);
    await user.click(hey);
    unmount();
    return navigator.clipboard.readText();
  };

  it('offers only the hey command before a run, and nothing without a URL', () => {
    const { hey, summary, unmount } = setup({}, null);
    expect(hey.disabled).toBe(false);
    expect(summary.disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'JSON' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'CSV' })).toHaveProperty('disabled', true);
    unmount();
    expect(setup({ url: '' }).hey.disabled).toBe(true);
  });

  it('builds a hey command for a plain GET run', async () => {
    expect(await heyCommand({})).toBe('hey -n 100 -c 5 -t 10 "https://a.test/x"');
  });

  it('builds a hey command with every option', async () => {
    expect(await heyCommand({
      url: 'https://a.test/x?v=1',
      method: 'POST',
      concurrency: 4,
      useHttp2: true,
      loadMode: { type: 'duration', n: 1, durationMs: 15_000 },
      rateLimit: { type: 'global', qps: 100 }, // hey limits each worker: 100 / 4
      timeoutMs: 20_000, // the hey default
      headers: [createBurstHeaderItem('X-A', 'say "hi"'), { ...createBurstHeaderItem('X-Off', '1'), enabled: false }],
      params: [createBurstParamItem('q', 'a b')],
      body: { mode: 'json', text: '{"a":"\\n"}' },
      auth: { username: 'me', password: 'p"w' },
    })).toBe(
      'hey -z 15s -c 4 -q 25 -h2 -m POST -H "X-A: say \\"hi\\"" ' +
      '-d "{\\"a\\":\\"\\\\n\\"}" -T "application/json" -a "me:p\\"w" "https://a.test/x?v=1&q=a%20b"'
    );
  });

  it('uses the per-worker rate as is and starts a query when needed', async () => {
    const command = await heyCommand({ rateLimit: { type: 'perWorker', qps: 30 }, params: [createBurstParamItem('q', '1')] });
    expect(command).toContain(' -q 30 ');
    expect(command).toContain('"https://a.test/x?q=1"');
  });

  it('sets the form content type unless a header or a raw body decides', async () => {
    const form = { method: 'POST' as const, body: { mode: 'form' as const, text: 'a=1' } };
    expect(await heyCommand(form)).toContain('-d "a=1" -T "application/x-www-form-urlencoded"');
    expect(await heyCommand({ ...form, headers: [createBurstHeaderItem('content-type', 'text/plain')] })).not.toContain('-T');
    expect(await heyCommand({ ...form, body: { mode: 'raw', text: 'a=1' } })).not.toContain('-T');
  });

  it('leaves out the body for GET and accepts an empty password', async () => {
    const command = await heyCommand({ body: { mode: 'raw', text: 'x' }, auth: { username: 'me', password: '' } });
    expect(command).not.toContain('-d');
    expect(command).toContain('-a "me:"');
  });

  it('protects special characters from the shell', async () => {
    const command = await heyCommand({
      url: 'https://a.test/$HOME?a=`id`',
      method: 'POST',
      headers: [createBurstHeaderItem('X-A', '$(id) wow!')],
      body: { mode: 'raw', text: '`id` $PATH \\' },
    });
    expect(command).toContain(String.raw`-H "X-A: \$(id) wow"'!'""`);
    expect(command).toContain('-d "\\`id\\` \\$PATH \\\\"');
    expect(command).toContain('"https://a.test/\\$HOME?a=\\`id\\`"');
  });

  it('rounds the timeout up to whole seconds, which is all hey accepts', async () => {
    expect(await heyCommand({ timeoutMs: 2500 })).toContain(' -t 3 ');
    // -t 0 would mean no timeout
    expect(await heyCommand({ timeoutMs: 100 })).toContain(' -t 1 ');
  });

  it('never exceeds the global rate', async () => {
    const rate = async (qps: number, concurrency: number) =>
      / -q (\S+) /.exec(await heyCommand({ rateLimit: { type: 'global', qps }, concurrency }))![1];
    expect(await rate(10, 4)).toBe('2.5');
    expect(await rate(10, 6)).toBe('1.666666');
    expect(await rate(1, 50)).toBe('0.02');
  });

  it('puts parameters before a fragment', async () => {
    expect(await heyCommand({ url: 'https://a.test/x#top', params: [createBurstParamItem('q', '1')] }))
      .toContain('"https://a.test/x?q=1#top"');
  });

  it('copies a readable summary', async () => {
    const { user, summary } = setup();
    await user.click(summary);
    const lines = (await navigator.clipboard.readText()).split('\n').map((line) => line.trim().replace(/\s+/g, ' '));
    expect(lines).toEqual([
      'Summary:', 'Total: 4.00s', 'Slowest: 2.50s', 'Fastest: 15ms', 'Average: 120ms', 'Requests/sec: 500.0000', '',
      'Total data: 2.93 MB', 'Size/request: 1.5 KB', '',
      'Latency distribution:', '50% in 100ms', '90% in 300ms', '95% in 450ms', '99% in 1.20s', '',
      'Status code distribution:', '[200] 1900 responses', '[404] 40 responses', '[500] 60 responses',
    ]);
  });

  it('confirms a copy for two seconds', async () => {
    const { hey, summary } = setup();
    vi.useFakeTimers();
    for (const button of [hey, summary]) {
      const check = () => button.querySelector('.lucide-check');
      fireEvent.click(button);
      await act(() => vi.advanceTimersByTimeAsync(1900));
      expect(check()).not.toBeNull();
      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(check()).toBeNull();
    }
  });

  it('shows an error and no check mark when copying fails', async () => {
    const error = vi.spyOn(toast, 'error');
    const success = vi.spyOn(toast, 'success');
    const { user, hey, summary } = setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    for (const button of [hey, summary]) {
      error.mockClear();
      await user.click(button);
      expect(error).toHaveBeenCalledExactlyOnceWith('Unable to copy to clipboard.');
      expect(button.querySelector('.lucide-check')).toBeNull();
    }
    expect(success).not.toHaveBeenCalled();
  });

  describe('downloads', () => {
    const download = async (name: 'JSON' | 'CSV') => {
      const blobs: Blob[] = [];
      const revoke = vi.fn();
      URL.createObjectURL = (blob) => { blobs.push(blob as Blob); return 'blob:results'; };
      URL.revokeObjectURL = revoke;
      const links: HTMLAnchorElement[] = [];
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
        links.push(this);
      });
      const { user } = setup();
      await user.click(screen.getByRole('button', { name }));
      expect(links[0].href).toBe('blob:results');
      expect(revoke).toHaveBeenCalledWith('blob:results');
      const text = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsText(blobs[0]);
      });
      return { text, type: blobs[0].type, filename: links[0].download };
    };
    const { createObjectURL, revokeObjectURL } = URL;
    afterEach(() => {
      Object.assign(URL, { createObjectURL, revokeObjectURL });
    });

    it('exports the full results as JSON', async () => {
      const { text, type, filename } = await download('JSON');
      expect(JSON.parse(text)).toEqual(JSON.parse(JSON.stringify(results)));
      expect(type).toBe('application/json');
      expect(filename).toMatch(/^burst-test-results-\d+\.json$/);
    });

    it('exports one metric per CSV row', async () => {
      const { text, type, filename } = await download('CSV');
      const rows = text.split('\n').map((line) => line.split(','));
      expect(rows.every((row) => row.length === 2)).toBe(true);
      expect(rows[0]).toEqual(['Metric', 'Value']);
      expect(Object.fromEntries(rows)).toMatchObject({
        'Total Requests': '2000',
        'Failed Requests': '100',
        'Total Time (ms)': '4000.00',
        RPS: '500.0000',
        'Avg Size (bytes)': '1536',
        'Latency p95 (ms)': '450.00',
        'Status 404': '40',
        'Errors - Timeout': '0',
        'Errors - HTTP 5xx': '60',
      });
      expect(type).toBe('text/csv');
      expect(filename).toMatch(/\.csv$/);
    });
  });
});
