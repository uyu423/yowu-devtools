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

const { send } = await loadWorker(() => import('./json-parser.worker'));

describe('JSON parser worker', () => {
  it('formats and minifies without touching the key order', () => {
    expect(
      send({ input: '{"b":[1, {"d":null,"c":"한"}],"a":true}', indent: 2, sortKeys: false, requestId: 7 })
    ).toEqual({
      success: true,
      requestId: 7,
      data: { b: [1, { d: null, c: '한' }], a: true },
      formatted: [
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
      ].join('\n'),
      minified: '{"b":[1,{"d":null,"c":"한"}],"a":true}',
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
    const { minified, data } = send({ input, indent: 2, sortKeys: true });
    expect(minified).toBe('{"__proto__":{"c":2,"d":1},"b":1}');
    expect(Object.keys(data as object)).toEqual(['__proto__', 'b']);
    expect((data as { d?: number }).d).toBeUndefined();
  });

  it('keeps numbers that JavaScript would change, also after cloning', () => {
    const input = '{"id":9007199254740993,"max":1e400}';
    const response = structuredClone(send({ input, indent: 2, sortKeys: false }));
    expect(response).toMatchObject({
      minified: input,
      formatted: '{\n  "id": 9007199254740993,\n  "max": 1e400\n}',
      data: {
        id: `${response.exactNumberPrefix}9007199254740993`,
        max: `${response.exactNumberPrefix}1e400`,
      },
    });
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
