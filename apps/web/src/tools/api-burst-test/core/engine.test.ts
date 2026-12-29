import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_STATE } from '../state';
import type { ApiBurstTestState, BurstProgress } from '../types';
import { runBurstTest, type RequestExecutor } from './engine';

const URL_UNDER_TEST = 'https://api.test/items';
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const requests = (n: number) => ({ type: 'requests' as const, n, durationMs: 1000 });
const duration = (durationMs: number) => ({ type: 'duration' as const, n: 1, durationMs });

function makeState(overrides: Partial<ApiBurstTestState>): ApiBurstTestState {
  return {
    ...DEFAULT_STATE,
    url: URL_UNDER_TEST,
    concurrency: 1,
    loadMode: requests(1),
    ...overrides,
  };
}

/** Server that answers after a fixed or per-request latency */
function server(
  latency: number | number[] = 0,
  respond: (index: number) => Response = () => new Response('ok')
) {
  const startedAt: number[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  const origin = performance.now();
  const executor = vi.fn<RequestExecutor>(async () => {
    const index = startedAt.length;
    startedAt.push(performance.now() - origin);
    maxInFlight = Math.max(maxInFlight, ++inFlight);
    const ms = typeof latency === 'number' ? latency : latency[index];
    if (ms > 0) await sleep(ms);
    inFlight--;
    return respond(index);
  });
  return { executor, startedAt, maxInFlight: () => maxInFlight };
}

async function run(
  overrides: Partial<ApiBurstTestState>,
  requestExecutor?: RequestExecutor,
  onProgress?: (progress: BurstProgress) => void
) {
  const pending = runBurstTest({
    state: makeState(overrides),
    requestExecutor,
    onProgress,
    abortController: new AbortController(),
  });
  await vi.runAllTimersAsync();
  return pending;
}

beforeEach(() => {
  vi.useFakeTimers();
});

describe('request building', () => {
  const sent = async (overrides: Partial<ApiBurstTestState>) => {
    const { executor } = server();
    await run(overrides, executor);
    const [url, options, timeoutMs] = executor.mock.calls[0];
    return { url, options, timeoutMs };
  };
  const item = (key: string, value: string, enabled = true) => ({ id: key + value, key, value, enabled });

  it('appends only enabled, named parameters to the existing query', async () => {
    const { url } = await sent({
      url: 'https://api.test/items?z=1',
      params: [item('q', 'a b&c'), item('off', '1', false), item('', 'nameless')],
    });
    expect([...new URL(url).searchParams]).toEqual([['z', '1'], ['q', 'a b&c']]);
  });

  it('leaves the URL untouched without parameters', async () => {
    expect((await sent({})).url).toBe(URL_UNDER_TEST);
  });

  it('encodes parameters for URLs that are not absolute', async () => {
    const params = [item('a b', 'c&d'), item('e', 'f')];
    expect((await sent({ url: '/items', params })).url).toBe('/items?a%20b=c%26d&e=f');
    expect((await sent({ url: '/items?x=1', params })).url).toBe('/items?x=1&a%20b=c%26d&e=f');
  });

  it('sends a body of 1 MB and refuses a larger one', async () => {
    const post = (text: string) => ({ method: 'POST' as const, body: { mode: 'raw' as const, text } });
    const largest = 'a'.repeat(1_048_576);
    expect((await sent(post(largest))).options.body).toBe(largest);

    const { executor } = server();
    const refused = runBurstTest({
      state: makeState(post(`${largest}a`)),
      requestExecutor: executor,
      abortController: new AbortController(),
    });
    await expect(refused).rejects.toThrow(RangeError);
    expect(executor).not.toHaveBeenCalled();
  });

  it('sends enabled headers', async () => {
    const { options } = await sent({
      headers: [item('X-One', '1'), item('X-Off', '2', false), item('', '3')],
    });
    expect(options.headers).toEqual({ 'X-One': '1' });
  });

  it('puts parameters before a fragment', async () => {
    const params = [item('q', '1')];
    expect((await sent({ url: 'https://api.test/items#top', params })).url).toBe('https://api.test/items?q=1#top');
    expect((await sent({ url: '/items#top', params })).url).toBe('/items?q=1#top');
  });

  it('recognises a content type header in any case', async () => {
    const post = { method: 'POST' as const, body: { mode: 'json' as const, text: '{}' } };
    const own = await sent({ ...post, headers: [item('content-type', 'application/vnd.api+json')] });
    expect(own.options.headers).toEqual({ 'content-type': 'application/vnd.api+json' });
    const blank = await sent({ ...post, headers: [item('content-type', '')] });
    expect(blank.options.headers).toEqual({ 'content-type': 'application/json' });
  });

  it.each([
    ['json', 'application/json'],
    ['form', 'application/x-www-form-urlencoded'],
    ['raw', undefined],
  ] as const)('derives the content type of a %s body', async (mode, contentType) => {
    const { options } = await sent({ method: 'POST', body: { mode, text: 'a=1' } });
    expect(options).toMatchObject({ method: 'POST', body: 'a=1' });
    expect((options.headers as Record<string, string>)['Content-Type']).toBe(contentType);
  });

  it('keeps an explicit Content-Type', async () => {
    const { options } = await sent({
      method: 'PUT',
      headers: [item('Content-Type', 'application/vnd.api+json')],
      body: { mode: 'json', text: '{}' },
    });
    expect(options.headers).toEqual({ 'Content-Type': 'application/vnd.api+json' });
  });

  it('sends no body with GET or when the body is blank', async () => {
    const get = await sent({ method: 'GET', body: { mode: 'json', text: '{}' } });
    const blank = await sent({ method: 'POST', body: { mode: 'json', text: '  ' } });
    for (const { options } of [get, blank]) {
      expect(options.body).toBeUndefined();
      expect(options.headers).toEqual({});
    }
  });

  it('keeps the timeout between 100 ms and 60 s', async () => {
    expect((await sent({ timeoutMs: 1 })).timeoutMs).toBe(100);
    expect((await sent({ timeoutMs: 2500 })).timeoutMs).toBe(2500);
    expect((await sent({ timeoutMs: 999_999 })).timeoutMs).toBe(60_000);
  });
});

describe('results', () => {
  it('computes latency percentiles, histogram and RPS from the measured requests', async () => {
    const started = Date.now();
    const result = await run({ loadMode: requests(4) }, server([40, 10, 30, 20]).executor);

    expect(result).toMatchObject({ totalRequests: 4, successRequests: 4, failedRequests: 0 });
    expect(result.totalTimeMs).toBeCloseTo(100);
    expect(result.rps).toBeCloseTo(40);
    expect(result.endTime - started).toBe(100);
    expect(result.latency.min).toBeCloseTo(10);
    expect(result.latency.max).toBeCloseTo(40);
    expect(result.latency.avg).toBeCloseTo(25);
    expect(result.latency.p50).toBeCloseTo(25); // halfway between 20 and 30
    expect(result.latency.p90).toBeCloseTo(37); // rank 2.7
    expect(result.latency.p95).toBeCloseTo(38.5); // rank 2.85
    expect(result.latency.p99).toBeCloseTo(39.7); // rank 2.97
    expect(result.histogramBuckets[0].rangeStart).toBeCloseTo(10);
    expect(result.histogramBuckets.at(-1)!.rangeEnd).toBeCloseTo(40);
  });

  it('separates successes, redirects, client and server errors', async () => {
    const statuses = [200, 201, 304, 404, 404, 503];
    const { executor } = server(5, (i) => new Response(null, { status: statuses[i] }));
    const result = await run({ loadMode: requests(6) }, executor);
    expect(result.statusCodes).toEqual({ 200: 1, 201: 1, 304: 1, 404: 2, 503: 1 });
    expect(result.successRequests).toBe(3);
    expect(result.failedRequests).toBe(3);
    expect(result.errors).toMatchObject({ http4xx: 2, http5xx: 1, network: 0 });
  });

  it('counts rejected requests without a status code and carries on', async () => {
    const executor = vi.fn<RequestExecutor>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new Error('socket closed'))
      .mockResolvedValue(new Response('ok'));
    const result = await run({ loadMode: requests(3) }, executor);
    expect(result).toMatchObject({ totalRequests: 3, successRequests: 1, failedRequests: 2 });
    expect(result.errors).toMatchObject({ cors: 1, network: 1 });
    expect(result.statusCodes).toEqual({ 200: 1 });
  });

  it('records one time series point per second with cumulative errors', async () => {
    // 250 ms per request: 4 requests each second, every fourth one fails
    const { executor } = server(250, (i) => new Response(null, { status: i % 4 === 3 ? 500 : 200 }));
    const result = await run({ loadMode: requests(8) }, executor);
    expect(result.timeSeries).toEqual([
      { timestamp: 1000, rps: 4, avgLatencyMs: 250, errorCount: 1 },
      { timestamp: 2000, rps: 4, avgLatencyMs: 250, errorCount: 2 },
    ]);
    expect(result.rps).toBeCloseTo(4);
  });
});

describe('throughput over time', () => {
  it('shows the rate of each second, including seconds without a response', async () => {
    const { executor } = server(2500);
    const result = await run({ concurrency: 5, loadMode: requests(10) }, executor);
    // 5 responses at 2.5 s and 5 at 5 s: 10 in 5 s
    expect(result.timeSeries).toEqual([
      { timestamp: 1000, rps: 0, avgLatencyMs: null, errorCount: 0 },
      { timestamp: 2000, rps: 0, avgLatencyMs: null, errorCount: 0 },
      { timestamp: 3000, rps: 5, avgLatencyMs: 2500, errorCount: 0 },
      { timestamp: 4000, rps: 0, avgLatencyMs: null, errorCount: 0 },
      { timestamp: 5000, rps: 5, avgLatencyMs: 2500, errorCount: 0 },
    ]);
    expect(result.rps).toBeCloseTo(2);
  });

  it('leaves out the last second when it is incomplete', async () => {
    const result = await run({ loadMode: requests(5) }, server(500).executor);
    expect(result.totalTimeMs).toBeCloseTo(2500);
    expect(result.timeSeries.map((point) => [point.timestamp, point.rps])).toEqual([[1000, 2], [2000, 2]]);
  });

  it('reports the busiest second as the peak', async () => {
    // 1 request in the first second, 10 in the second, 1 in the third: 12 in 3 s
    const latency = [1000, ...Array<number>(10).fill(100), 1000];
    const result = await run({ loadMode: requests(12) }, server(latency).executor);
    expect(result.rps).toBeCloseTo(4);
    expect(result.peakRps).toBe(10);
  });

  it('does not take a fast first response for the peak', async () => {
    // Responses at 10, 1010, 2010 and 3010 ms: never more than one in a second
    const result = await run({ loadMode: requests(4) }, server([10, 1000, 1000, 1000]).executor);
    expect(result.rps).toBeCloseTo(4 / 3.01);
    expect(result.peakRps).toBeCloseTo(4 / 3.01); // the peak is at least the average
  });
});

it('describes all requests of a long run, not a sample', async () => {
  // 3000 requests: latencies 1 to 3000 ms in a scrambled order (7 and 3000 share no factor)
  const latency = Array.from({ length: 3000 }, (_, i) => ((i * 7) % 3000) + 1);
  const { latency: metrics, histogramBuckets } = await run({ loadMode: requests(3000) }, server(latency).executor);
  expect(metrics.min).toBeCloseTo(1);
  expect(metrics.max).toBeCloseTo(3000);
  expect(metrics.avg).toBeCloseTo(1500.5);
  // Percentile p of 1 to 3000 is 1 + p% of 2999
  expect(metrics.p10).toBeCloseTo(300.9);
  expect(metrics.p25).toBeCloseTo(750.75);
  expect(metrics.p50).toBeCloseTo(1500.5);
  expect(metrics.p75).toBeCloseTo(2250.25);
  expect(metrics.p99).toBeCloseTo(2970.01);
  expect(histogramBuckets.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(3000);
});

describe('response body handling', () => {
  const bodyStub = (parts: Partial<Response>) => ({ status: 200, ...parts }) as Response;

  it('cancels the body and reports no bytes in cancel mode', async () => {
    const cancel = vi.fn(async () => {});
    const executor = async () => bodyStub({ body: { cancel } as unknown as ReadableStream<Uint8Array<ArrayBuffer>> });
    const result = await run({ loadMode: requests(2) }, executor);
    expect(cancel).toHaveBeenCalledTimes(2);
    expect(result.totalDataBytes).toBe(0);
  });

  it('defaults to cancelling for states saved without a body mode', async () => {
    const response = new Response('payload');
    await run({ bodyHandling: undefined }, async () => response);
    expect(response.bodyUsed).toBe(true);
  });

  it.each(['stream', 'full'] as const)('measures UTF-8 bytes in %s mode', async (bodyHandling) => {
    // "héllo" is 5 characters and 6 bytes
    const { executor } = server(0, () => new Response('héllo'));
    const result = await run({ bodyHandling, loadMode: requests(3) }, executor);
    expect(result.totalDataBytes).toBe(18);
    expect(result.avgSizeBytes).toBe(6);
  });

  it.each(['stream', 'full'] as const)('measures binary bytes in %s mode', async (bodyHandling) => {
    // None of these bytes is valid UTF-8 on its own; the first three look like a byte order mark
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, 0xff, 0x80]);
    const result = await run({ bodyHandling }, async () => new Response(bytes));
    expect(result.totalDataBytes).toBe(5);
  });

  it.each(['cancel', 'stream'] as const)('accepts responses without a body in %s mode', async (bodyHandling) => {
    const result = await run({ bodyHandling }, async () => new Response(null, { status: 204 }));
    expect(result).toMatchObject({ successRequests: 1, totalDataBytes: 0, statusCodes: { 204: 1 } });
  });

  it.each(['cancel', 'stream', 'full'] as const)('still counts the response when the body breaks in %s mode', async (bodyHandling) => {
    const fail = async () => { throw new Error('broken body'); };
    const response = bodyStub({
      text: fail,
      body: { cancel: fail, getReader: () => ({ read: fail }) } as unknown as ReadableStream<Uint8Array<ArrayBuffer>>,
    });
    const result = await run({ bodyHandling }, async () => response);
    expect(result).toMatchObject({ successRequests: 1, failedRequests: 0, totalDataBytes: 0 });
  });
});

describe('load shape', () => {
  it('runs all workers in parallel until the duration is over', async () => {
    const { executor, maxInFlight } = server(100);
    const result = await run({ concurrency: 3, loadMode: duration(1000) }, executor);
    // 3 workers x 10 requests of 100 ms
    expect(result.totalRequests).toBe(30);
    expect(result.rps).toBeCloseTo(30);
    expect(maxInFlight()).toBe(3);
  });

  it('limits a duration run to 60 seconds', async () => {
    const result = await run({ loadMode: duration(120_000) }, server(10_000).executor);
    expect(result.totalRequests).toBe(6);
    expect(result.totalTimeMs).toBeCloseTo(60_000);
  });

  it('limits a request run to 10,000 requests', async () => {
    const result = await run({ loadMode: requests(20_000) }, server().executor);
    expect(result.totalRequests).toBe(10_000);
  });

  it.each([[2.9, 2], [0, 1], [NaN, 1]])('runs a concurrency of %d as %i workers', async (concurrency, workers) => {
    const { executor, maxInFlight } = server(100);
    await run({ concurrency, loadMode: requests(6) }, executor);
    expect(executor).toHaveBeenCalledTimes(6);
    expect(maxInFlight()).toBe(workers);
  });

  it('caps concurrency at 6 for HTTP/1.1 and 50 for HTTP/2', async () => {
    const http1 = server(100);
    await run({ concurrency: 80, loadMode: duration(100) }, http1.executor);
    expect(http1.maxInFlight()).toBe(6);
    const http2 = server(100);
    await run({ concurrency: 80, useHttp2: true, loadMode: duration(100) }, http2.executor);
    expect(http2.maxInFlight()).toBe(50);
  });
});

/** Highest number of starts in any one-second window [t, t + 1000) */
const busiestSecond = (startedAt: number[]) => Math.max(...startedAt.map((from) =>
  startedAt.filter((ms) => ms >= from && ms < from + 1000).length));

describe('request limit', () => {
  it.each([
    [100, 5],
    [7, 3],
    [6, 6],
  ])('sends exactly %i requests with %i workers', async (n, concurrency) => {
    const { executor, maxInFlight } = server(20);
    const result = await run({ concurrency, loadMode: requests(n) }, executor);
    expect(executor).toHaveBeenCalledTimes(n);
    expect(result.totalRequests).toBe(n);
    expect(maxInFlight()).toBe(concurrency);
  });

  it('never rounds a fractional number of requests up', async () => {
    const { executor } = server(20);
    await run({ concurrency: 2, loadMode: requests(2.5) }, executor);
    expect(executor).toHaveBeenCalledTimes(2);
  });

  it('counts requests that wait for the rate limit', async () => {
    const { executor, startedAt } = server(20);
    const result = await run({ concurrency: 5, rateLimit: { type: 'global', qps: 10 }, loadMode: requests(12) }, executor);
    expect(startedAt).toHaveLength(12);
    // The twelfth request starts after 11 intervals of 100 ms; nobody waits for a slot after it
    expect(result.totalTimeMs).toBeCloseTo(1120);
  });
});

describe('rate limiting', () => {
  it.each(['global', 'perWorker'] as const)('spaces the requests of one worker evenly (%s)', async (type) => {
    const { executor, startedAt } = server();
    const result = await run({ rateLimit: { type, qps: 2 }, loadMode: requests(5) }, executor);
    [0, 500, 1000, 1500, 2000].forEach((ms, i) => expect(startedAt[i]).toBeCloseTo(ms));
    expect(result.totalTimeMs).toBeCloseTo(2000);
  });

  it('lets waiting time pass while a slow request is running', async () => {
    const { executor, startedAt } = server([700, 0, 0]);
    await run({ rateLimit: { type: 'global', qps: 1 }, loadMode: requests(3) }, executor);
    // 700 ms of the one-second interval are over, so the next request waits 300 ms.
    // Timers drop fractions of a millisecond, hence the tolerance.
    [0, 1000, 2000].forEach((ms, i) => expect(Math.abs(startedAt[i] - ms)).toBeLessThanOrEqual(2));
  });

  it('does not make up for time lost to a slow request', async () => {
    const { executor, startedAt } = server([700, 2500, 0, 0]);
    await run({ rateLimit: { type: 'global', qps: 1 }, loadMode: requests(4) }, executor);
    // The second request ends at 3500 ms, one and a half intervals late
    [0, 1000, 3500, 4500].forEach((ms, i) => expect(Math.abs(startedAt[i] - ms)).toBeLessThanOrEqual(10));
  });

  it('limits the rate to 1000 requests per second', async () => {
    const { executor, startedAt } = server();
    await run({ rateLimit: { type: 'global', qps: 5000 }, loadMode: requests(1002) }, executor);
    expect(startedAt[1]).toBeCloseTo(1);
    expect(startedAt[1001]).toBeCloseTo(1001);
  });

  it.each([
    // type, req/s, workers, seconds, requests: rate x seconds, times workers when the limit is per worker
    ['global', 10, 5, 60, 600],
    ['perWorker', 10, 5, 60, 3000],
    ['global', 3, 5, 10, 30],
    ['perWorker', 0.5, 2, 10, 10],
  ] as const)('%s limit of %d req/s with %i workers for %i s sends %i requests', async (type, qps, concurrency, seconds, expected) => {
    const { executor, startedAt } = server(50);
    const result = await run({ concurrency, rateLimit: { type, qps }, loadMode: duration(seconds * 1000) }, executor);
    expect(startedAt).toHaveLength(expected);
    expect(startedAt.at(-1)).toBeLessThan(seconds * 1000);
    expect(busiestSecond(startedAt)).toBeLessThanOrEqual(Math.ceil(qps) * (type === 'global' ? 1 : concurrency));
    expect(result.totalTimeMs).toBeGreaterThanOrEqual(seconds * 1000);
    expect(result.totalTimeMs).toBeLessThanOrEqual(seconds * 1000 + 50);
  });

  it('does not send a burst after the browser held back the timers', async () => {
    const { executor, startedAt } = server();
    const realSetTimeout = globalThis.setTimeout;
    // A hidden tab runs timers once per second
    let throttled = true;
    vi.stubGlobal('setTimeout', (callback: () => void, ms = 0) => {
      const due = performance.now() + ms;
      return realSetTimeout(callback, throttled ? Math.ceil(due / 1000) * 1000 - performance.now() : ms);
    });
    const pending = runBurstTest({
      state: makeState({ concurrency: 6, rateLimit: { type: 'global', qps: 10 }, loadMode: duration(8000) }),
      requestExecutor: executor,
      abortController: new AbortController(),
    });
    await vi.advanceTimersByTimeAsync(4000);
    throttled = false;
    await vi.runAllTimersAsync();
    await pending;
    expect(busiestSecond(startedAt)).toBeLessThanOrEqual(10);
    // One per second until 4000 ms, then the wait that was already throttled, then ten per second:
    // 0, 1000, 2000, 3000, 4000, and 5000 to 7900 in steps of 100
    expect(startedAt).toHaveLength(35);
  });
});

it('waits again when a timer fires early', async () => {
  const { executor, startedAt } = server();
  const realSetTimeout = globalThis.setTimeout;
  vi.stubGlobal('setTimeout', (callback: () => void, ms = 0) => realSetTimeout(callback, ms > 1 ? ms - 1 : ms));
  await run({ rateLimit: { type: 'global', qps: 10 }, loadMode: requests(3) }, executor);
  [0, 100, 200].forEach((ms, i) => expect(startedAt[i]).toBeCloseTo(ms));
});

describe('progress', () => {
  it('reports at most every 100 ms and ends with the full count', async () => {
    const updates: BurstProgress[] = [];
    await run({ loadMode: requests(30) }, server(10).executor, (p) => updates.push(p));
    expect(updates.length).toBeLessThanOrEqual(5);
    for (let i = 1; i < updates.length - 1; i++) {
      expect(updates[i].elapsedMs - updates[i - 1].elapsedMs).toBeGreaterThanOrEqual(100);
    }
    expect(updates.at(-1)).toMatchObject({ completedRequests: 30, totalRequests: 30, effectiveConcurrency: 0 });
    expect(updates.at(-1)!.currentRps).toBeCloseTo(100);
  });

  it('reports the configured duration and the requests in flight', async () => {
    const updates: BurstProgress[] = [];
    await run({ concurrency: 2, loadMode: duration(500) }, server([100, 150, 400, 400, 1, 1]).executor, (p) => updates.push(p));
    // The first worker finished at 100 ms while the second was still waiting
    expect(updates[0]).toMatchObject({ completedRequests: 1, durationMs: 500, effectiveConcurrency: 1 });
    expect(updates[0].currentRps).toBeCloseTo(10);
  });
});

describe('cancellation', () => {
  const start = (overrides: Partial<ApiBurstTestState>, requestExecutor?: RequestExecutor) => {
    const abortController = new AbortController();
    const pending = runBurstTest({ state: makeState(overrides), abortController, requestExecutor });
    return { abortController, pending };
  };

  it('returns empty results when aborted before the start', async () => {
    const abortController = new AbortController();
    abortController.abort();
    const executor = vi.fn<RequestExecutor>();
    const result = await runBurstTest({ state: makeState({}), abortController, requestExecutor: executor });
    expect(executor).not.toHaveBeenCalled();
    expect(result).toMatchObject({ totalRequests: 0, rps: 0, peakRps: 0, avgSizeBytes: 0, histogramBuckets: [], timeSeries: [] });
    expect(result.networkTiming.sampleCount).toBe(0);
  });

  it('aborts running fetches and starts no new ones', async () => {
    const fetchMock = vi.fn((_url: string, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
    }));
    vi.stubGlobal('fetch', fetchMock);
    const { abortController, pending } = start({ concurrency: 2, loadMode: requests(50) });
    await vi.advanceTimersByTimeAsync(300);
    abortController.abort();
    const result = await pending;
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ totalRequests: 2, failedRequests: 2, statusCodes: {} });
    expect(result.errors.aborted).toBe(2);
    expect(result.latency.max).toBeCloseTo(300);
  });

  it('stops at once when aborted during a rate limit wait', async () => {
    const { executor } = server();
    const { abortController, pending } = start(
      { concurrency: 3, rateLimit: { type: 'global', qps: 0.1 }, loadMode: requests(5) },
      executor
    );
    await vi.advanceTimersByTimeAsync(500);
    abortController.abort();
    const result = await pending; // no further timers needed
    expect(result.totalRequests).toBe(1);
    expect(result.totalTimeMs).toBeCloseTo(500);
  });

  it('sends nothing after an abort during a rate limit wait', async () => {
    const { executor } = server();
    const { abortController, pending } = start(
      { rateLimit: { type: 'global', qps: 1 }, loadMode: requests(5) },
      executor
    );
    await vi.advanceTimersByTimeAsync(500);
    abortController.abort();
    await vi.runAllTimersAsync();
    expect((await pending).totalRequests).toBe(1);
    expect(executor).toHaveBeenCalledTimes(1);
  });
});

describe('built-in fetch', () => {
  it('passes method, headers and body to fetch', async () => {
    const fetchMock = vi.fn(async () => new Response('ok'));
    vi.stubGlobal('fetch', fetchMock);
    const result = await run({ method: 'POST', body: { mode: 'json', text: '{"a":1}' } });
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(URL_UNDER_TEST, expect.objectContaining({
      method: 'POST',
      body: '{"a":1}',
      headers: { 'Content-Type': 'application/json' },
    }));
    expect(result.successRequests).toBe(1);
  });

  it('bypasses the browser cache', async () => {
    // With the cache, Chrome sends extra requests after cancelled bodies (100 became 146)
    // and runs requests to the same URL one after the other
    const fetchMock = vi.fn(async () => new Response('ok'));
    vi.stubGlobal('fetch', fetchMock);
    await run({});
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(URL_UNDER_TEST, expect.objectContaining({ cache: 'no-store' }));
  });

  it('gives up on a request after the timeout', async () => {
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
    }));
    const result = await run({ timeoutMs: 200 });
    expect(result).toMatchObject({ totalRequests: 1, failedRequests: 1 });
    expect(result.errors).toMatchObject({ timeout: 1, aborted: 0 });
    expect(result.totalTimeMs).toBeCloseTo(200);
  });

  /** Headers after 150 ms and one chunk, then the rest of the body after `restMs` (or never) */
  const slowBody = (restMs?: number, status = 200) => async (_url: string, init: RequestInit) => {
    await sleep(150);
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(3));
        init.signal!.addEventListener('abort', () => controller.error(new DOMException('Aborted', 'AbortError')));
        if (restMs !== undefined) {
          setTimeout(() => {
            controller.enqueue(new Uint8Array(4));
            controller.close();
          }, restMs);
        }
      },
    });
    return new Response(body, { status });
  };

  it.each(['stream', 'full'] as const)('gives up on a body that stalls in %s mode', async (bodyHandling) => {
    vi.stubGlobal('fetch', slowBody(undefined, 500));
    const result = await run({ bodyHandling, timeoutMs: 200, loadMode: requests(2) });
    expect(result).toMatchObject({ totalRequests: 2, successRequests: 0, failedRequests: 2 });
    expect(result.errors).toMatchObject({ timeout: 2, aborted: 0, http5xx: 0 });
    // The 200 ms include the wait for the headers
    expect(result.totalTimeMs).toBeCloseTo(400);
  });

  it.each(['stream', 'full'] as const)('accepts a slow body within the timeout in %s mode', async (bodyHandling) => {
    vi.stubGlobal('fetch', slowBody(40));
    const result = await run({ bodyHandling, timeoutMs: 200 });
    expect(result).toMatchObject({ successRequests: 1, failedRequests: 0, totalDataBytes: 7 });
    expect(result.totalTimeMs).toBeCloseTo(190);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['stream', 'full'] as const)('counts a request stopped during its body as aborted in %s mode', async (bodyHandling) => {
    vi.stubGlobal('fetch', slowBody());
    const abortController = new AbortController();
    const pending = runBurstTest({ state: makeState({ bodyHandling, loadMode: requests(5) }), abortController });
    await vi.advanceTimersByTimeAsync(180);
    abortController.abort();
    const result = await pending;
    expect(result).toMatchObject({ totalRequests: 1, successRequests: 0, failedRequests: 1 });
    expect(result.errors).toMatchObject({ aborted: 1, timeout: 0 });
  });
});

describe('extension requests that never end', () => {
  const stalled: RequestExecutor = () => new Promise(() => {});

  it('gives up on them after the timeout', async () => {
    const result = await run({ timeoutMs: 200, loadMode: requests(2) }, stalled);
    expect(result).toMatchObject({ totalRequests: 2, failedRequests: 2, statusCodes: {} });
    expect(result.errors.timeout).toBe(2);
    expect(result.totalTimeMs).toBeCloseTo(400);
  });

  it('does not wait for them after Stop', async () => {
    const abortController = new AbortController();
    const pending = runBurstTest({ state: makeState({}), requestExecutor: stalled, abortController });
    await vi.advanceTimersByTimeAsync(50);
    abortController.abort();
    const result = await pending;
    expect(result.errors.aborted).toBe(1);
    expect(result.totalTimeMs).toBeCloseTo(50);
  });
});

describe('network timing', () => {
  const entry = (values: Partial<PerformanceResourceTiming>) => ({
    name: URL_UNDER_TEST, nextHopProtocol: '', fetchStart: 0, requestStart: 0, responseStart: 0, responseEnd: 0,
    ...values,
  }) as PerformanceResourceTiming;
  const withEntries = async (perRequest: PerformanceResourceTiming[][]) => {
    let call = 0;
    vi.spyOn(performance, 'getEntriesByType').mockImplementation(() => perRequest[call++] ?? []);
    return (await run({ loadMode: requests(perRequest.length) }, server(1).executor)).networkTiming;
  };

  it('averages queue and network time over the requests', async () => {
    const timing = await withEntries([
      [entry({ nextHopProtocol: 'h2', fetchStart: 100, requestStart: 110, responseStart: 150, responseEnd: 170 })],
      [entry({ nextHopProtocol: 'h3', fetchStart: 200, requestStart: 230, responseStart: 250, responseEnd: 330 })],
    ]);
    expect(timing).toEqual({
      protocol: 'h2',
      hasTimingAllowOrigin: true,
      avgStalledMs: 20, // (10 + 30) / 2
      avgNetworkLatencyMs: 80, // (60 + 100) / 2
      sampleCount: 2,
    });
  });

  it('uses the latest entry of the tested URL only', async () => {
    const timing = await withEntries([[
      entry({ fetchStart: 0, requestStart: 5, responseEnd: 10 }),
      entry({ fetchStart: 20, requestStart: 21, responseEnd: 29 }),
      entry({ name: 'https://other.test/', fetchStart: 0, requestStart: 500, responseEnd: 900 }),
    ]]);
    expect(timing).toMatchObject({ avgStalledMs: 1, avgNetworkLatencyMs: 8, sampleCount: 1 });
  });

  it('reports no averages when the server hides timing details', async () => {
    expect(await withEntries([[entry({ fetchStart: 5, responseEnd: 90 })]])).toEqual({
      protocol: null, hasTimingAllowOrigin: false, avgNetworkLatencyMs: null, avgStalledMs: null, sampleCount: 1,
    });
  });

  it('skips requests whose start time is unknown', async () => {
    expect(await withEntries([[entry({ responseStart: 50, responseEnd: 90 })]])).toMatchObject({
      hasTimingAllowOrigin: true, avgNetworkLatencyMs: null, avgStalledMs: null,
    });
  });

  it('keeps at most 100 samples', async () => {
    const one = [entry({ requestStart: 1, responseEnd: 2 })];
    expect((await withEntries(Array(120).fill(one))).sampleCount).toBe(100);
  });

  it('works in browsers without the Resource Timing API', async () => {
    const now = performance.now.bind(performance);
    vi.stubGlobal('performance', { now });
    const result = await run({}, server(20).executor);
    expect(result.successRequests).toBe(1);
    expect(result.networkTiming).toMatchObject({ protocol: null, sampleCount: 0 });
  });
});

afterEach(() => {
  vi.clearAllTimers();
});
