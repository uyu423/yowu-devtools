import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  findChangedPages,
  INDEXNOW_KEY,
  submitPages,
  type Tools,
} from '../../indexnow';

const SITE = 'https://tools.yowu.dev';
const API = 'https://api.indexnow.org/indexnow';
const KEY_FILE = `/${INDEXNOW_KEY}.txt`;
const BUILD = '2026-12-30T10:00:00.000Z';

type Answer = () => Response | Promise<Response>;
const text = (body: string, status = 200) => () =>
  new Response(body, { status });
const version = (buildTime: string) =>
  text(JSON.stringify({ version: '1.0.0', buildTime }));

/** Answers by address without query; with a list, one after the other. */
function setup(answers: Record<string, Answer | Answer[]>, timeout?: number) {
  const logs: string[] = [];
  const fetch = vi.fn(async (input: string, init: RequestInit) => {
    const answer = answers[input.replace(SITE, '').split('?')[0]];
    const next = Array.isArray(answer)
      ? answer.length > 1
        ? answer.shift()
        : answer[0]
      : answer;
    if (!next) throw new Error(`unexpected request: ${input}`);
    // Like the real fetch(), give up when the signal says so
    return Promise.race([
      next(),
      new Promise<never>((_, reject) => {
        const signal = init.signal!;
        signal.addEventListener('abort', () => reject(signal.reason));
      }),
    ]);
  });
  const sleep = vi.fn(async () => {});
  const tools: Tools = {
    fetch: fetch as unknown as typeof globalThis.fetch,
    log: (message) => logs.push(message),
    sleep,
    requestTimeout: timeout,
  };
  const submissions = () => fetch.mock.calls.filter(([url]) => url === API);
  return { tools, logs, fetch, sleep, submissions };
}

const never: Answer = () => new Promise<Response>(() => {});
const networkError: Answer = () => Promise.reject(new TypeError('fetch failed'));

it('has a key that the protocol allows', () => {
  expect(INDEXNOW_KEY).toMatch(/^[\da-f]{32}$/);
});

describe('findChangedPages', () => {
  const dates = {
    '/': '2026-12-29 aaaaaaaa',
    '/json/': '2026-12-30 bbbbbbbb',
    '/ko-KR/json/': '2026-12-30 cccccccc',
    '/new/': '2026-12-30 dddddddd',
  };
  const live = (body: string, status?: number) => ({
    '/page-dates.json': text(body, status),
  });

  it('finds other texts, also of the same day, and new pages', async () => {
    const { tools, logs } = setup(
      live(
        JSON.stringify({
          '/': '2026-12-29 aaaaaaaa',
          '/json/': '2026-12-29 11111111',
          '/ko-KR/json/': '2026-12-30 22222222',
          '/removed/': '2026-12-29 33333333',
        })
      )
    );
    expect(await findChangedPages(dates, tools)).toEqual([
      '/json/',
      '/ko-KR/json/',
      '/new/',
    ]);
    expect(logs).toEqual(['IndexNow: 3 of 4 pages changed']);
  });

  it('finds nothing when the texts are the same', async () => {
    // Another date alone, as after a merge, is no change
    const same = { ...dates, '/json/': '2026-12-29 bbbbbbbb' };
    const { tools, logs } = setup(live(JSON.stringify(same)));
    expect(await findChangedPages(dates, tools)).toEqual([]);
    expect(logs).toEqual(['IndexNow: 0 of 4 pages changed']);
  });

  it.each<[string, Answer, string]>([
    ['is missing', text('Not found', 404), '/page-dates.json answered 404'],
    ['is not JSON', text('<html>'), 'SyntaxError'],
    ['is null', text('null'), 'has no page dates'],
    ['has no pages', text('{}'), 'has no page dates'],
    ['cannot be reached', networkError, 'fetch failed'],
    ['does not answer in time', never, 'TimeoutError'],
  ])('reports no page when the live file %s', async (_, answer, reason) => {
    const { tools, logs } = setup({ '/page-dates.json': answer }, 20);
    expect(await findChangedPages(dates, tools)).toEqual([]);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toContain('unknown, nothing will be submitted');
    expect(logs[0]).toContain(reason);
  });
});

describe('submitPages', () => {
  const pages = ['/json/', '/ko-KR/json/'];
  const live = {
    '/version.json': version(BUILD),
    [KEY_FILE]: text(INDEXNOW_KEY),
  };

  it('sends one request with the changed pages', async () => {
    const { tools, logs, submissions, sleep } = setup({
      ...live,
      [API]: text('', 200),
    });
    await submitPages(pages, BUILD, tools);
    expect(submissions()).toHaveLength(1);
    const [, init] = submissions()[0];
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      'Content-Type': 'application/json; charset=utf-8',
    });
    expect(JSON.parse(init.body as string)).toEqual({
      host: 'tools.yowu.dev',
      key: INDEXNOW_KEY,
      keyLocation: `https://tools.yowu.dev/${INDEXNOW_KEY}.txt`,
      urlList: [
        'https://tools.yowu.dev/json/',
        'https://tools.yowu.dev/ko-KR/json/',
      ],
    });
    expect(sleep).not.toHaveBeenCalled();
    expect(logs).toEqual(['IndexNow: status 200, 2 addresses accepted']);
  });

  it('sends no request when nothing changed', async () => {
    const { tools, logs, fetch } = setup({});
    await submitPages([], BUILD, tools);
    expect(fetch).not.toHaveBeenCalled();
    expect(logs).toEqual(['IndexNow: no changed pages, nothing submitted']);
  });

  it.each<[string, Answer, string]>([
    ['202', text('', 202), 'IndexNow: status 202, 2 addresses accepted'],
    [
      '429',
      text('', 429),
      '::warning::IndexNow: status 429 (too many requests), 2 addresses not accepted',
    ],
    [
      '403',
      text('', 403),
      '::warning::IndexNow: status 403, 2 addresses not accepted',
    ],
    [
      'a network error',
      networkError,
      '::warning::IndexNow: no status, request failed (TypeError: fetch failed), 2 addresses not accepted',
    ],
  ])('logs %s and does not try again', async (_, answer, message) => {
    const { tools, logs, submissions } = setup({ ...live, [API]: answer });
    await submitPages(pages, BUILD, tools);
    expect(logs).toEqual([message]);
    expect(submissions()).toHaveLength(1);
  });

  it('gives up when the engine does not answer in time', async () => {
    const { tools, logs } = setup({ ...live, [API]: never }, 20);
    await submitPages(pages, BUILD, tools);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatch(
      /^::warning::IndexNow: no status, request failed \(TimeoutError: .+\), 2 addresses not accepted$/
    );
  });

  it('waits for the new build and the key file', async () => {
    const { tools, logs, sleep, submissions } = setup({
      '/version.json': [
        version('2026-12-29T23:59:59.999Z'),
        networkError,
        version(BUILD),
      ],
      [KEY_FILE]: [
        text(INDEXNOW_KEY),
        text(INDEXNOW_KEY),
        text('Not found', 404),
        text('another key'),
        text(INDEXNOW_KEY),
      ],
      [API]: () => {
        expect(sleep).toHaveBeenCalledTimes(4);
        return new Response('', { status: 200 });
      },
    });
    await submitPages(pages, BUILD, tools);
    expect(sleep.mock.calls).toEqual([[15_000], [15_000], [15_000], [15_000]]);
    expect(submissions()).toHaveLength(1);
    expect(logs).toEqual(['IndexNow: status 200, 2 addresses accepted']);
  });

  it('accepts a later build, for a job that is run again', async () => {
    const { tools, submissions } = setup({
      ...live,
      '/version.json': version('2026-12-31T00:00:00.000Z'),
      [API]: text('', 200),
    });
    await submitPages(pages, BUILD, tools);
    expect(submissions()).toHaveLength(1);
  });

  it('submits nothing when the build does not become live', async () => {
    const { tools, logs, sleep, submissions } = setup({
      ...live,
      '/version.json': version('2026-12-29T00:00:00.000Z'),
    });
    await submitPages(pages, BUILD, tools);
    // 40 pauses of 15 seconds: 10 minutes
    expect(sleep).toHaveBeenCalledTimes(40);
    expect(submissions()).toEqual([]);
    expect(logs).toEqual([
      `::warning::IndexNow: build ${BUILD} or the key file is not live after 41 checks, 2 addresses not submitted`,
    ]);
  });
});

describe('indexnow-cli.ts', () => {
  // Node runs the file as in the workflow, but with a fake fetch()
  const fakeFetch = `globalThis.fetch = async (url) => {
    if (url === '${API}') return new Response('', { status: 202 });
    if (url.includes('/page-dates.json')) return Response.json({ '/': 'd 1', '/json/': 'd 1' });
    if (url.includes('/version.json')) return Response.json({ buildTime: '${BUILD}' });
    return new Response('${INDEXNOW_KEY}');
  }`;
  const run = (command: string, env: Record<string, string>, cwd = '.') =>
    execFileSync(
      process.execPath,
      [
        '--import',
        `data:text/javascript,${encodeURIComponent(fakeFetch)}`,
        resolve('indexnow-cli.ts'),
        command,
      ],
      { cwd, encoding: 'utf-8', env: { PATH: process.env.PATH, ...env } }
    );

  it('passes the changed pages from the build to the submission', () => {
    const dir = mkdtempSync(join(tmpdir(), 'indexnow-'));
    try {
      const output = join(dir, 'output');
      mkdirSync(join(dir, 'dist'));
      writeFileSync(
        join(dir, 'dist/page-dates.json'),
        JSON.stringify({ '/': 'd 1', '/json/': 'd 2' })
      );
      writeFileSync(
        join(dir, 'dist/version.json'),
        JSON.stringify({ buildTime: BUILD })
      );
      expect(run('compare', { GITHUB_OUTPUT: output }, dir)).toBe(
        'IndexNow: 1 of 2 pages changed\n'
      );
      expect(readFileSync(output, 'utf-8')).toBe(
        `changed=["/json/"]\nbuild_time=${BUILD}\n`
      );
    } finally {
      rmSync(dir, { recursive: true });
    }
    expect(run('submit', { CHANGED: '["/json/"]', BUILD_TIME: BUILD })).toBe(
      'IndexNow: status 202, 1 addresses accepted\n'
    );
  });

  it('ends without an error when a value is missing', () => {
    expect(run('submit', { CHANGED: '["/json/"]' })).toBe(
      '::warning::IndexNow: Error: BUILD_TIME is not set\n'
    );
  });
});
