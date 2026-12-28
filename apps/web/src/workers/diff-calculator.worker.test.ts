import { describe, expect, it, vi } from 'vitest';

/** Loads the worker script and talks to it through its message handler */
async function loadWorker(load: () => Promise<unknown>) {
  await load();
  const handler = self.onmessage as unknown as (event: { data: object }) => void;
  self.onmessage = null;
  return {
    send(data: object) {
      const reply = vi.fn();
      vi.stubGlobal('postMessage', reply);
      handler({ data });
      expect(reply).toHaveBeenCalledOnce();
      return reply.mock.calls[0][0] as Record<string, unknown>;
    },
  };
}

const { send } = await loadWorker(() => import('./diff-calculator.worker'));

const diff = (left: string, right: string, options = {}) =>
  send({ left, right, ignoreWhitespace: false, ignoreCase: false, requestId: 5, ...options })
    .diffs as [number, string][];
const changes = (diffs: [number, string][]) => diffs.filter(([op]) => op !== 0);
const side = (diffs: [number, string][], removed: number) =>
  diffs.filter(([op]) => op !== removed).map(([, text]) => text).join('');

describe('diff worker', () => {
  it('describes both texts completely', () => {
    const left = 'the quick fox\nsleeps';
    const right = 'the slow fox\nsleeps now';
    const diffs = diff(left, right);
    expect(side(diffs, 1)).toBe(left);
    expect(side(diffs, -1)).toBe(right);
    expect(diffs[0]).toEqual([0, 'the ']);
    expect(diffs.at(-1)).toEqual([1, ' now']);
  });

  it('reports equal texts without changes', () => {
    expect(diff('same', 'same')).toEqual([[0, 'same']]);
  });

  it('ignores case only when asked, showing the right-hand text', () => {
    expect(changes(diff('Hello', 'hello'))).toEqual([[-1, 'H'], [1, 'h']]);
    const ignored = diff('Hello', 'hello', { ignoreCase: true });
    expect(changes(ignored)).toEqual([]);
    expect(side(ignored, -1)).toBe('hello');
  });

  it('ignores whitespace only when asked', () => {
    expect(changes(diff('a b', 'a  b'))).toEqual([[1, ' ']]);
    expect(changes(diff('a b', 'a  b', { ignoreWhitespace: true }))).toEqual([]);
  });

  it('still reports real changes when differences are ignored', () => {
    const options = { ignoreCase: true, ignoreWhitespace: true };
    expect(changes(diff('cat', 'dog', options))).toEqual([[-1, 'cat'], [1, 'dog']]);
    expect(changes(diff('one', 'one two', options))).toEqual([[1, ' two']]);
  });

  it('answers with an error when a text is missing', () => {
    expect(
      send({ left: null, right: 'a', ignoreWhitespace: false, ignoreCase: false, requestId: 6 })
    ).toEqual({ success: false, requestId: 6, error: expect.stringMatching(/\S/) });
  });
});
