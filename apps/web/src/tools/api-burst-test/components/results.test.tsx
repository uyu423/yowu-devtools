import { screen, within } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCALE_STORAGE_KEY } from '@/lib/constants';
import { renderApp } from '@/test/renderApp';
import { createEmptyErrorBreakdown } from '../core/errors';
import type {
  BurstProgress,
  BurstTestResults,
  NetworkTimingInfo as Timing,
} from '../types';
import { DetailedSummary } from './DetailedSummary';
import { ErrorsTable } from './ErrorsTable';
import { LatencyDistribution } from './LatencyDistribution';
import { LatencyHistogram } from './LatencyHistogram';
import { NetworkTimingInfo } from './NetworkTimingInfo';
import { ResultPanel } from './ResultPanel';
import { StatusCodeChart } from './StatusCodeChart';
import { SummaryCards } from './SummaryCards';
import { TimeSeriesChart } from './TimeSeriesChart';

const KO = '/ko-KR/api-burst-test/';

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
  networkTiming: {
    protocol: null,
    hasTimingAllowOrigin: false,
    avgNetworkLatencyMs: null,
    avgStalledMs: null,
    sampleCount: 0,
  },
  histogramBuckets: [],
  timeSeries: [],
  statusCodes: { 200: 1900, 500: 60, 404: 40 },
  errors: { ...createEmptyErrorBreakdown(), http4xx: 40, http5xx: 60 },
};
const empty: BurstTestResults = {
  ...results,
  totalRequests: 0,
  successRequests: 0,
  failedRequests: 0,
  rps: 0,
  peakRps: 0,
};
/** Text of a figure with its label, unit and note */
const statOf = (label: string) =>
  screen.getByText(label).closest('dt')!.parentElement!.textContent;

it('shows units, limits and numbers in the language of the page', () => {
  const cards = renderApp(<SummaryCards results={results} />, KO);
  expect(cards.container.textContent).toContain('500.00/초');
  cards.unmount();
  const latency = renderApp(<LatencyDistribution latency={results.latency} />, KO);
  expect(statOf('50%')).toBe('50%100ms 이내');
  latency.unmount();
  const point = { timestamp: 1000, rps: 40, avgLatencyMs: 1, errorCount: 0 };
  const chart = renderApp(
    <TimeSeriesChart data={[point, { ...point, timestamp: 2000 }]} metric="rps" />,
    KO
  );
  expect(screen.getByText(/^최대: 40/)).toBeTruthy();
  chart.unmount();
  renderApp(
    <SummaryCards results={{ ...results, rps: 1234.5 }} />,
    '/es-ES/api-burst-test/'
  );
  expect(screen.getByText('1234,50')).toBeTruthy();
});

describe('SummaryCards', () => {
  it('shows totals, throughput, p95 and the error rate', () => {
    renderApp(<SummaryCards results={results} />);
    expect(statOf('Total')).toBe('Total2,000');
    expect(statOf('RPS')).toBe('RPS500.00/sec');
    expect(statOf('p95')).toBe('p95450ms');
    expect(statOf('Errors')).toBe('Errors5.0%');
  });

  it('shows a zero error rate when nothing was sent, and keeps long values', () => {
    renderApp(
      <SummaryCards
        results={{
          ...empty,
          rps: 1_234_567.5,
          latency: { ...results.latency, p95: 92_500 },
        }}
      />
    );
    expect(statOf('Errors')).toBe('Errors0.0%');
    expect(screen.getByText('1,234,567.50')).toBeTruthy();
    expect(screen.getByText('1m 32.5s')).toBeTruthy();
  });

  // jsdom has no layout, so this checks the rules that decide it
  it('fits the figures to the column without cutting them off', () => {
    const { container } = renderApp(<SummaryCards results={results} />);
    const classes = [...container.querySelectorAll('[class]')].flatMap(
      (node) => [...node.classList]
    );
    expect(
      classes.filter((name) =>
        /^(truncate|overflow-hidden|whitespace-nowrap)$/.test(name)
      )
    ).toEqual([]);
    // The width of the window says nothing about the width of the column
    expect(classes.filter((name) => /^(sm|md|lg|xl|2xl):/.test(name))).toEqual([]);
    expect(classes.filter((name) => name.includes('auto-fit'))).toHaveLength(1);
  });
});

describe('DetailedSummary', () => {
  it('shows timing, throughput, data and success rates', () => {
    renderApp(<DetailedSummary results={results} />);
    expect(statOf('Start')).toMatch(/09:08:07/);
    expect(statOf('End')).toMatch(/09:08:11/);
    expect(statOf('Total Time')).toBe('Total Time4.00s');
    expect(statOf('Fastest')).toBe('Fastest15ms');
    expect(statOf('Slowest')).toBe('Slowest2.50s');
    expect(statOf('Average')).toBe('Average120ms');
    expect(statOf('Avg RPS')).toBe('Avg RPS500.00req/s');
    expect(statOf('Peak RPS')).toMatch(/612\.3[45]req\/s/);
    expect(statOf('Total Data')).toBe('Total Data2.93 MB'); // 3,072,000 / 1,048,576
    expect(statOf('Success / Failure')).toBe(
      'Success / Failure1,900 / 10095.0% / 5.0%'
    );
  });

  it('avoids dividing by zero when nothing was sent', () => {
    renderApp(<DetailedSummary results={empty} />);
    expect(statOf('Success / Failure')).toBe(
      'Success / Failure0 / 00.0% / 0.0%'
    );
  });
});

describe('LatencyDistribution', () => {
  it('shows the measured percentiles', () => {
    renderApp(<LatencyDistribution latency={results.latency} />);
    expect(statOf('50%')).toBe('50%in 100ms');
    expect(statOf('90%')).toBe('90%in 300ms');
    expect(statOf('95%')).toBe('95%in 450ms');
    expect(statOf('99%')).toBe('99%in 1.20s');
  });

  it('shows lower percentiles only when they were measured', () => {
    const { unmount } = renderApp(
      <LatencyDistribution
        latency={{ ...results.latency, p10: 20, p25: 45, p75: 180 }}
      />
    );
    expect(statOf('10%')).toBe('10%in 20ms');
    expect(statOf('25%')).toBe('25%in 45ms');
    expect(statOf('75%')).toBe('75%in 180ms');
    unmount();
    renderApp(<LatencyDistribution latency={results.latency} />);
    for (const label of ['10%', '25%', '75%']) {
      expect(screen.queryByText(label)).toBeNull();
    }
  });
});

describe('LatencyHistogram', () => {
  const bucket = (rangeStart: number, count: number) => ({
    label: '',
    count,
    rangeStart,
    rangeEnd: rangeStart + 10,
  });
  const rows = () => screen.getAllByRole('listitem');
  const bars = () =>
    rows().map(
      (row) => row.querySelector<HTMLElement>('[style]')?.style.width
    );

  it('scales bars to the largest range and draws none for an empty one', () => {
    renderApp(
      <LatencyHistogram buckets={[bucket(10, 2000), bucket(20, 500), bucket(30, 0)]} />
    );
    expect(rows().map((row) => row.textContent)).toEqual([
      '0.010s 2,000',
      '0.020s 500',
      '0.030s 0',
    ]);
    expect(bars()).toEqual(['100%', '25%', undefined]);
  });

  // jsdom has no layout, so this checks the rule that decides it
  it('keeps the bar of a single slow request visible', () => {
    renderApp(<LatencyHistogram buckets={[bucket(10, 9999), bucket(20, 1)]} />);
    expect([...rows()[1].querySelector('[style]')!.classList]).toContain('min-w-1');
  });

  it('says when there is no data', () => {
    renderApp(<LatencyHistogram buckets={[]} />);
    expect(screen.getByText('No data available')).toBeTruthy();
  });
});

describe('StatusCodeChart', () => {
  it('lists codes in ascending order with their share', () => {
    const { container } = renderApp(
      <StatusCodeChart
        statusCodes={{ 503: 100, 200: 1500, 404: 200, 301: 150, 101: 50 }}
      />
    );
    expect(
      screen.getAllByRole('listitem').map((row) => row.textContent)
    ).toEqual([
      '101 Switching Protocols 50 (2.5%)',
      '200 OK 1,500 (75.0%)',
      '301 Moved Permanently 150 (7.5%)',
      '404 Not Found 200 (10.0%)',
      '503 Service Unavailable 100 (5.0%)',
    ]);
    expect(
      [...container.querySelectorAll<HTMLElement>('[style]')].map(
        (bar) => bar.style.width
      )
    ).toEqual(['2.5%', '75%', '7.5%', '10%', '5%']);
  });

  it('says when no response arrived', () => {
    renderApp(<StatusCodeChart statusCodes={{}} />);
    expect(screen.getByText('No data available')).toBeTruthy();
  });
});

describe('ErrorsTable', () => {
  const rows = () =>
    screen
      .getAllByRole('row')
      .slice(1)
      .map((row) =>
        within(row)
          .getAllByRole('cell')
          .map((cell) => cell.textContent)
      );

  it('lists only the errors that occurred, with their share of all requests', () => {
    renderApp(
      <ErrorsTable
        errors={{ ...createEmptyErrorBreakdown(), timeout: 1, cors: 1500 }}
        totalRequests={3000}
      />
    );
    expect(rows()).toEqual([
      ['Timeout', '1', '0.03%'],
      ['CORS Blocked', '1,500', '50.00%'],
      ['Total', '1,501', '50.03%'],
    ]);
  });

  it('does not divide by a missing total', () => {
    renderApp(
      <ErrorsTable
        errors={{ ...createEmptyErrorBreakdown(), network: 2 }}
        totalRequests={0}
      />
    );
    expect(rows()).toEqual([
      ['Network Error', '2', '0.00%'],
      ['Total', '2', '0.00%'],
    ]);
  });

  it('confirms a run without errors', () => {
    renderApp(
      <ErrorsTable errors={createEmptyErrorBreakdown()} totalRequests={5} />
    );
    expect(screen.getByText(/No errors occurred/)).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });
});

describe('TimeSeriesChart', () => {
  const point = (timestamp: number, rps: number) => ({
    timestamp,
    rps,
    avgLatencyMs: rps * 1.25,
    errorCount: 0,
  });
  const data = [point(1000, 10), point(2000, 20), point(65_000, 40)];
  const dots = (container: HTMLElement) =>
    [...container.querySelectorAll('path')].map((dot) => dot.getAttribute('d'));

  it('plots the points against the maximum and labels the time axis', () => {
    const { container } = renderApp(<TimeSeriesChart data={data} metric="rps" />);
    expect(screen.getByRole('heading', { name: 'RPS Over Time' })).toBeTruthy();
    expect(
      screen.getByRole('img', { name: 'RPS Over Time, Max: 40req/s' })
    ).toBeTruthy();
    expect(
      screen.getAllByText(/^\d\d:\d\d$/).map((label) => label.textContent)
    ).toEqual(['00:01', '00:02', '01:05']);
    // x from 5 to 95, y from 85 (zero) up to 5 (maximum)
    expect(container.querySelector('polyline')!.getAttribute('points')).toBe(
      '5,65 50,45 95,5'
    );
    expect(dots(container)).toEqual(['M5 65h0', 'M50 45h0', 'M95 5h0']);
  });

  it('shows the highest latency in milliseconds', () => {
    renderApp(<TimeSeriesChart data={data} metric="latency" />);
    expect(screen.getByText('Max: 50.0ms')).toBeTruthy();
  });

  it('labels only start and end for two points', () => {
    renderApp(<TimeSeriesChart data={data.slice(0, 2)} metric="rps" />);
    expect(
      screen.getAllByText(/^\d\d:\d\d$/).map((el) => el.textContent)
    ).toEqual(['00:01', '00:02']);
  });

  it('drops the dots but keeps the line for long runs', () => {
    const long = Array.from({ length: 21 }, (_, i) => point(i * 1000, i));
    const { container } = renderApp(<TimeSeriesChart data={long} metric="rps" />);
    expect(dots(container)).toEqual([]);
    expect(
      container.querySelector('polyline')!.getAttribute('points')!.split(' ')
    ).toHaveLength(21);
  });

  const silent = { timestamp: 2000, rps: 0, avgLatencyMs: null, errorCount: 0 };

  it('skips seconds without a response in the latency graph only', () => {
    const gap = [point(1000, 10), silent, point(3000, 20)];
    const latency = renderApp(<TimeSeriesChart data={gap} metric="latency" />);
    expect(dots(latency.container)).toHaveLength(2);
    latency.unmount();
    const rps = renderApp(<TimeSeriesChart data={gap} metric="rps" />);
    expect(dots(rps.container)).toHaveLength(3);
  });

  it('says when no second had a response', () => {
    renderApp(<TimeSeriesChart data={[silent]} metric="latency" />);
    expect(screen.getByText('Latency Over Time')).toBeTruthy();
    expect(screen.getByText('No data available')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
  });
});

describe('NetworkTimingInfo', () => {
  const show = (timing: Partial<Timing>) =>
    renderApp(
      <NetworkTimingInfo
        networkTiming={{ ...results.networkTiming, ...timing }}
        toolLatency={results.latency}
      />
    );

  it('explains missing timing data', () => {
    show({});
    expect(screen.getByText('Network timing unavailable')).toBeTruthy();
    expect(screen.queryByText(/Timing Samples/)).toBeNull();
  });

  it('compares tool latency with network and queue time', () => {
    show({
      protocol: 'h2',
      hasTimingAllowOrigin: true,
      avgNetworkLatencyMs: 80,
      avgStalledMs: 40,
      sampleCount: 12,
    });
    expect(screen.getByText('HTTP/2')).toBeTruthy();
    expect(statOf('Tool Latency')).toBe('Tool Latency120ms');
    expect(statOf('Avg Network Latency')).toBe('Avg Network Latency80ms');
    expect(statOf('Avg Queued Time')).toBe('Avg Queued Time40msHigh queue time');
    expect(screen.getByText(/Timing Samples/).textContent).toBe(
      'Timing Samples: 12'
    );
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

  it.each([
    ['http/1.1', 'HTTP/1.1'],
    ['H3', 'HTTP/3'],
    ['spdy', 'SPDY'],
  ])('names the protocol %s as %s', (protocol, name) => {
    show({ protocol });
    expect(screen.getByText(name)).toBeTruthy();
  });
});

describe('ResultPanel during a run', () => {
  const progress: BurstProgress = {
    completedRequests: 1500,
    totalRequests: 6000,
    elapsedMs: 2500,
    durationMs: 10_000,
    currentRps: 600.04,
    isRunning: true,
    effectiveConcurrency: 1,
  };
  const percent = () =>
    screen
      .getByRole('progressbar', { name: 'Running...' })
      .getAttribute('aria-valuenow');

  it('shows the share of the requests', () => {
    renderApp(
      <ResultPanel run={{ status: 'running', mode: 'requests', progress }} />
    );
    expect(screen.getByText('1,500 / 6,000')).toBeTruthy();
    expect(screen.getByText('600.0 req/s')).toBeTruthy();
    expect(percent()).toBe('25');
  });

  it('shows the elapsed time and never exceeds 100%', () => {
    renderApp(
      <ResultPanel
        run={{
          status: 'running',
          mode: 'duration',
          progress: { ...progress, elapsedMs: 12_500 },
        }}
      />
    );
    expect(screen.getByText('12.50s / 10.00s')).toBeTruthy();
    expect(percent()).toBe('100');
  });
});

describe('saving the results', () => {
  const setup = () =>
    renderApp(<ResultPanel run={{ status: 'done', results }} />, KO);

  it('copies a readable summary, in English on every page', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: '요약 복사' }));
    const lines = (await navigator.clipboard.readText())
      .split('\n')
      .map((line) => line.trim().replace(/\s+/g, ' '));
    expect(lines).toEqual([
      'Summary:', 'Total: 4.00s', 'Slowest: 2.50s', 'Fastest: 15ms', 'Average: 120ms', 'Requests/sec: 500.0000', '',
      'Total data: 2.93 MB', 'Size/request: 1.5 KB', '',
      'Latency distribution:', '50% in 100ms', '90% in 300ms', '95% in 450ms', '99% in 1.20s', '',
      'Status code distribution:', '[200] 1900 responses', '[404] 40 responses', '[500] 60 responses',
    ]);
  });

  describe('downloads', () => {
    const { createObjectURL, revokeObjectURL } = URL;
    afterEach(() => {
      Object.assign(URL, { createObjectURL, revokeObjectURL });
    });
    const download = async (name: 'JSON' | 'CSV') => {
      const blobs: Blob[] = [];
      URL.createObjectURL = (blob) => {
        blobs.push(blob as Blob);
        return 'blob:results';
      };
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(toast, 'success');
      const links: HTMLAnchorElement[] = [];
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
        function (this: HTMLAnchorElement) {
          links.push(this);
        }
      );
      const { user } = setup();
      await user.click(screen.getByRole('button', { name }));
      expect(links[0].href).toBe('blob:results');
      const text = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsText(blobs[0]);
      });
      return { text, type: blobs[0].type, fileName: links[0].download };
    };

    it('exports the full results as JSON', async () => {
      const { text, type, fileName } = await download('JSON');
      expect(JSON.parse(text)).toEqual(JSON.parse(JSON.stringify(results)));
      expect(type).toBe('application/json');
      expect(fileName).toMatch(/^burst-test-results-\d+\.json$/);
    });

    it('exports one metric per CSV row', async () => {
      const { text, type, fileName } = await download('CSV');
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
      expect(fileName).toMatch(/\.csv$/);
    });
  });
});
