import { once } from 'node:events';
import { Worker as Thread } from 'node:worker_threads';
import { expect, it, onTestFinished, vi } from 'vitest';
import type { SearchRequest } from './search';
import { createSearchClient, TIME_LIMIT_MS } from './searchClient';

/** What regex.worker.ts does, in a thread of Node, which reads TypeScript itself */
const SCRIPT = `
  const { parentPort, workerData } = require('node:worker_threads');
  Promise.all(workerData.map((url) => import(url))).then(([engine, syntax]) => {
    const flags = engine.getSupportedFlags();
    parentPort.on('message', (request) => {
      const features = syntax.findFeatures(request.pattern, request.flags);
      parentPort.postMessage({ type: 'features', features });
      const outcome = engine.search(request, flags);
      parentPort.postMessage({ type: 'outcome', outcome });
    });
    parentPort.postMessage({ type: 'ready', flags });
  });
`;

const request = (pattern: string, text: string): SearchRequest => ({
  pattern,
  flags: '',
  text,
  replacement: null,
});

it('ends a pattern that would run for hours, and searches on', async () => {
  // Only the time limit is fake: no waiting, and no race on a slow computer
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const threads: Thread[] = [];
  onTestFinished(async () => {
    await Promise.all(threads.map((thread) => thread.terminate()));
  });
  const client = createSearchClient(() => {
    const thread = new Thread(SCRIPT, {
      eval: true,
      workerData: ['./search.ts', './features.ts'].map(
        (file) => new URL(file, import.meta.url).href
      ),
    });
    threads.push(thread);
    return {
      postMessage: (data: unknown) => thread.postMessage(data),
      terminate: () => void thread.terminate(),
      addEventListener: (type: string, listener: (event: object) => void) =>
        thread.on(type, (data) => listener({ data })),
    } as unknown as Worker;
  });
  const until = (isDone: () => boolean) =>
    new Promise<void>((resolve) => {
      const check = () => {
        if (!isDone()) return;
        leave();
        resolve();
      };
      const leave = client.subscribe(check);
    });

  const slow = request('^(a+)+$', `${'a'.repeat(50)}!`);
  const started = until(() => client.getState().features?.request === slow);
  client.search(slow);
  await started;
  const exited = once(threads[0], 'exit');
  vi.advanceTimersByTime(TIME_LIMIT_MS);
  expect(client.getState().finished!.outcome).toEqual({ kind: 'timeout' });
  await exited;

  const next = request('b+', 'abb');
  const found = until(() => client.getState().finished?.request === next);
  client.search(next);
  await found;
  expect(client.getState().finished!.outcome).toMatchObject({
    kind: 'found',
    matches: [{ index: 1, length: 2 }],
  });
  expect(threads).toHaveLength(2);
});
