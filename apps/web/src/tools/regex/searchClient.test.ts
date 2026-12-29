import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RegexWorkerMessage } from '@/workers/regex.worker';
import type { SearchRequest } from './search';
import {
  createSearchClient,
  START_LIMIT_MS,
  TIME_LIMIT_MS,
} from './searchClient';

class FakeWorker extends EventTarget {
  postMessage = vi.fn();
  terminate = vi.fn();
  say(data: RegexWorkerMessage) {
    this.dispatchEvent(new MessageEvent('message', { data }));
  }
  ready(flags = 'gd') {
    this.say({ type: 'ready', flags });
  }
  explain(category: string) {
    this.say({ type: 'features', features: [{ category, features: ['X'] }] });
  }
  finish(message: string) {
    this.say({ type: 'outcome', outcome: { kind: 'invalid', message } });
  }
}

const request = (pattern: string): SearchRequest => ({
  pattern,
  flags: '',
  text: 'a',
  replacement: null,
});
const [A, B] = [request('a'), request('b')];

let workers: FakeWorker[];
let client: ReturnType<typeof createSearchClient>;
const outcome = () => client.getState().finished?.outcome;

beforeEach(() => {
  vi.useFakeTimers();
  workers = [];
  client = createSearchClient(() => {
    const worker = new FakeWorker();
    workers.push(worker);
    return worker as unknown as Worker;
  });
});

describe('a search', () => {
  it('waits until the worker is ready and uses it again for the next one', () => {
    client.search(A);
    expect(workers[0].postMessage).not.toHaveBeenCalled();
    workers[0].ready('gi');
    expect(client.getState().supportedFlags).toBe('gi');
    expect(workers[0].postMessage).toHaveBeenLastCalledWith(A);
    expect(client.getState().running).toBe(A);
    workers[0].finish('one');
    expect(client.getState()).toMatchObject({
      running: null,
      finished: { request: A, outcome: { kind: 'invalid', message: 'one' } },
    });

    client.search(B);
    expect(workers[0].postMessage).toHaveBeenLastCalledWith(B);
    // The old result is still there, with the request it belongs to
    expect(client.getState().finished!.request).toBe(A);
    workers[0].finish('two');
    expect(client.getState().finished!.request).toBe(B);
    expect(workers).toHaveLength(1);
  });

  it('starts the worker without a request', () => {
    client.search(null);
    expect(workers).toHaveLength(1);
    workers[0].ready();
    vi.advanceTimersByTime(START_LIMIT_MS + TIME_LIMIT_MS);
    expect(workers[0].postMessage).not.toHaveBeenCalled();
    expect(client.getState().finished).toBeNull();
  });

  it('stops a running one for the next, whose time starts anew', () => {
    client.search(A);
    workers[0].ready();
    vi.advanceTimersByTime(TIME_LIMIT_MS - 1);
    client.search(B);
    expect(workers[0].terminate).toHaveBeenCalledOnce();
    workers[1].ready();
    vi.advanceTimersByTime(TIME_LIMIT_MS - 1);
    // Was on its way when the worker was stopped
    workers[0].finish('late');
    workers[0].dispatchEvent(new Event('error'));
    expect(client.getState()).toMatchObject({ running: B, finished: null });
    workers[1].finish('in time');
    expect(outcome()).toEqual({ kind: 'invalid', message: 'in time' });
  });

  it('does not load the worker again for every change on a slow network', () => {
    client.search(A);
    client.search(B);
    expect(workers).toHaveLength(1);
    workers[0].ready();
    expect(workers[0].postMessage.mock.calls).toEqual([[B]]);
  });

  it('is stopped and forgotten without a request', () => {
    client.search(A);
    workers[0].ready();
    client.search(null);
    expect(workers[0].terminate).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(TIME_LIMIT_MS);
    expect(client.getState()).toMatchObject({ running: null, finished: null });
  });
});

describe('the time limit', () => {
  it('stops the worker, starts a new one and keeps the explanation', () => {
    client.search(A);
    vi.advanceTimersByTime(START_LIMIT_MS - 1);
    workers[0].ready();
    workers[0].explain('Groups');
    vi.advanceTimersByTime(TIME_LIMIT_MS - 1);
    expect(outcome()).toBeUndefined();
    vi.advanceTimersByTime(1);
    expect(outcome()).toEqual({ kind: 'timeout' });
    expect(client.getState().features!.groups[0].category).toBe('Groups');
    expect(workers[0].terminate).toHaveBeenCalledOnce();
    expect(workers).toHaveLength(2);

    workers[1].ready();
    expect(workers[1].postMessage).not.toHaveBeenCalled();
    client.search(B);
    expect(workers[1].postMessage).toHaveBeenLastCalledWith(B);
  });

  it('removes the explanation of the previous pattern', () => {
    client.search(A);
    workers[0].ready();
    workers[0].explain('Groups');
    workers[0].finish('');
    client.search(B);
    expect(client.getState().features).not.toBeNull();
    vi.advanceTimersByTime(TIME_LIMIT_MS);
    expect(client.getState().features).toBeNull();
  });

  it('applies again after a retry, which keeps the outcome until then', () => {
    client.search(A);
    workers[0].ready();
    vi.advanceTimersByTime(TIME_LIMIT_MS);
    workers[1].ready();
    client.retry();
    client.retry();
    expect(workers[1].postMessage.mock.calls).toEqual([[A]]);
    expect(client.getState().running).toBe(A);
    expect(outcome()).toEqual({ kind: 'timeout' });
    workers[1].finish('now');
    expect(outcome()).toEqual({ kind: 'invalid', message: 'now' });
  });
});

describe('a worker that fails', () => {
  it.each([
    ['cannot be loaded', () => workers[0].dispatchEvent(new Event('error'))],
    ['never gets ready', () => vi.advanceTimersByTime(START_LIMIT_MS)],
  ])('is reported when it %s, and replaced for the next search', (_, fail) => {
    client.search(A);
    fail();
    expect(outcome()).toEqual({ kind: 'crash' });
    expect(workers).toHaveLength(1);
    client.retry();
    workers[1].ready();
    workers[1].finish('fine');
    expect(outcome()).toEqual({ kind: 'invalid', message: 'fine' });
  });

  it('is only reported once there is a search', () => {
    client.search(null);
    workers[0].dispatchEvent(new Event('error'));
    expect(outcome()).toBeUndefined();
    client.search(A);
    expect(workers).toHaveLength(2);
  });

  it('is reported when the browser does not allow one', () => {
    client = createSearchClient(() => {
      throw new Error('blocked');
    });
    client.search(null);
    expect(outcome()).toBeUndefined();
    client.search(A);
    expect(client.getState().finished).toEqual({
      request: A,
      outcome: { kind: 'unavailable' },
    });
  });
});

it('tells its listeners about changes until they leave', () => {
  const listener = vi.fn();
  const leave = client.subscribe(listener);
  client.search(A);
  expect(listener).toHaveBeenCalled();
  leave();
  listener.mockClear();
  workers[0].ready();
  expect(listener).not.toHaveBeenCalled();
});

it('ends its worker when the tool is closed', () => {
  client.search(A);
  workers[0].ready();
  client.stop();
  expect(workers[0].terminate).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(TIME_LIMIT_MS);
  expect(workers).toHaveLength(1);
  expect(client.getState().running).toBeNull();
});
