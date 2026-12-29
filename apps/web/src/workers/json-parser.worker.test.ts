import { describe, expect, it, vi } from 'vitest';
import { indexJsonLines } from '@/lib/jsonLines';

/** Loads the worker script and talks to it through its message handler */
async function loadWorker(load: () => Promise<unknown>) {
  await load();
  const handler = self.onmessage as unknown as (event: { data: object }) => void;
  self.onmessage = null;
  const call = (data: object) => {
    const reply = vi.fn();
    vi.stubGlobal('postMessage', reply);
    handler({ data });
    expect(reply).toHaveBeenCalledOnce();
    return reply.mock.calls[0];
  };
  return { call, send: (data: object) => call(data)[0] as Record<string, unknown> };
}

const { call, send } = await loadWorker(() => import('./json-parser.worker'));

describe('JSON parser worker', () => {
  it('formats and minifies without touching the key order', () => {
    const formatted = [
      '{',
      '  "b": [',
      '    1,',
      '    {',
      '      "d": null,',
      '      "c": "한"',
      '    }',
      '  ],',
      '  "a": true',
      '}',
    ].join('\n');
    expect(
      send({ input: '{"b":[1, {"d":null,"c":"한"}],"a":true}', indent: 2, sortKeys: false, requestId: 7 })
    ).toEqual({
      success: true,
      requestId: 7,
      formatted,
      minified: '{"b":[1,{"d":null,"c":"한"}],"a":true}',
      lines: indexJsonLines(formatted),
    });
  });

  it('sorts keys at every level but keeps the order of arrays', () => {
    expect(
      send({ input: '{"b":[{"d":1,"c":2},3,1],"a":null}', indent: 4, sortKeys: true })
    ).toMatchObject({
      minified: '{"a":null,"b":[{"c":2,"d":1},3,1]}',
      formatted: expect.stringMatching(/^\{\n {4}"a": null,\n {4}"b": \[\n {8}\{/),
    });
  });

  it('keeps a key named __proto__ when sorting', () => {
    const input = '{"b":1,"__proto__":{"d":1,"c":2}}';
    expect(send({ input, indent: 2, sortKeys: true })).toMatchObject({
      minified: '{"__proto__":{"c":2,"d":1},"b":1}',
      formatted: '{\n  "__proto__": {\n    "c": 2,\n    "d": 1\n  },\n  "b": 1\n}',
    });
  });

  it('keeps numbers that JavaScript would change', () => {
    const input = '{"id":9007199254740993,"max":1e400}';
    expect(send({ input, indent: 2, sortKeys: false })).toMatchObject({
      minified: input,
      formatted: '{\n  "id": 9007199254740993,\n  "max": 1e400\n}',
    });
  });

  it('hands over the line numbers without copying them', () => {
    const [response, options] = call({ input: '[[1]]', indent: 2, sortKeys: false });
    const received = structuredClone(response, options);
    expect([...received.lines.ends]).toEqual([4, 3, 0, 0, 0]);
    expect([...received.lines.parents]).toEqual([0, 1, 2, 1, 0]);
    for (const name of ['starts', 'ends', 'counts', 'parents']) {
      expect(received.lines[name]).toHaveLength(5);
      expect(response.lines[name]).toHaveLength(0);
    }
  });

  it('answers invalid input with an error for the same request', () => {
    const response = send({ input: '{"a":}', indent: 2, sortKeys: false, requestId: 'x' });
    expect(response).toEqual({
      success: false,
      requestId: 'x',
      error: expect.stringMatching(/\S/),
    });
  });
});
