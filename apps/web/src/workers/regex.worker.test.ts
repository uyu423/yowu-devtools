import { afterAll, describe, expect, it, vi } from 'vitest';

const post = vi.hoisted(() => {
  const original = self.postMessage;
  const mock = vi.fn();
  self.postMessage = mock;
  return { mock, original };
});
await import('./regex.worker');
const handler = self.onmessage as unknown as (event: { data: object }) => void;
self.onmessage = null;
const started = [...post.mock.mock.calls];

afterAll(() => {
  self.postMessage = post.original;
});

function send(data: object) {
  post.mock.mockClear();
  handler({ data });
  return post.mock.mock.calls.map(([message]) => message as object);
}

const REQUEST = { pattern: '(a)+', flags: 'g', text: 'ba', replacement: null };

describe('regex worker', () => {
  it('says that it is ready, with the flags of this browser', () => {
    // Node, which runs the tests, knows all of them
    expect(started).toEqual([[{ type: 'ready', flags: 'gimsuydv' }]]);
  });

  it('explains the pattern before it searches', () => {
    expect(send(REQUEST)).toEqual([
      {
        type: 'features',
        features: [
          { category: 'Quantifiers', features: ['OneOrMore'] },
          { category: 'Groups', features: ['CapturingGroup'] },
          { category: 'Flags', features: ['GlobalFlag'] },
        ],
      },
      {
        type: 'outcome',
        outcome: {
          kind: 'found',
          matches: [{ index: 1, length: 1, groups: [[1, 2]], namedGroups: [] }],
          isResultTooLong: false,
        },
      },
    ]);
  });

  it('answers a pattern that is not valid', () => {
    expect(send({ ...REQUEST, pattern: '(a' })[1]).toEqual({
      type: 'outcome',
      outcome: {
        kind: 'invalid',
        message: expect.stringMatching(/^Invalid regular expression/),
      },
    });
  });
});
