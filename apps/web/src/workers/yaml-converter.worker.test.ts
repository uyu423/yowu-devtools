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

const { send } = await loadWorker(() => import('./yaml-converter.worker'));

describe('YAML converter worker', () => {
  it('converts YAML to JSON with the chosen indent', () => {
    const source = 'base: &b\n  on: yes\n  n: 1.5\nlist: [~, "2", *b]\n';
    const response = send({ source, direction: 'yaml2json', indent: 4, requestId: 1 });
    expect(response).toMatchObject({ success: true, requestId: 1 });
    // YAML 1.2: `on` and `yes` are plain strings
    expect(JSON.parse(response.output as string)).toEqual({
      base: { on: 'yes', n: 1.5 },
      list: [null, '2', { on: 'yes', n: 1.5 }],
    });
    expect(response.output).toMatch(/^\{\n {4}"base": \{\n {8}"on"/);
  });

  it('converts JSON to YAML and quotes strings that look like other types', () => {
    expect(
      send({ source: '{"a":{"b":"1","c":1,"d":"true"}}', direction: 'json2yaml', indent: 4, requestId: 2 })
    ).toEqual({
      success: true,
      requestId: 2,
      output: 'a:\n    b: "1"\n    c: 1\n    d: "true"\n',
    });
  });

  it('keeps every digit of integers beyond 2^53 in both directions', () => {
    const yaml = 'a: 9007199254740993\nb: -9007199254740993\n';
    const json = '{\n  "a": 9007199254740993,\n  "b": -9007199254740993\n}';
    expect(
      send({ source: yaml, direction: 'yaml2json', indent: 2, requestId: 5 })
    ).toEqual({ success: true, requestId: 5, output: json });
    expect(
      send({ source: json, direction: 'json2yaml', indent: 2, requestId: 6 })
    ).toEqual({ success: true, requestId: 6, output: yaml });
  });

  it('reports where the YAML is broken', () => {
    const response = send({ source: 'a: 1\nb: "open', direction: 'yaml2json', indent: 2, requestId: 3 });
    expect(response).toMatchObject({ success: false, requestId: 3 });
    expect(response.error).toMatch(/line 2, col/);
    expect(response).not.toHaveProperty('output');
  });

  it('reports invalid JSON for the same request', () => {
    expect(
      send({ source: '{a: 1}', direction: 'json2yaml', indent: 2, requestId: 4 })
    ).toEqual({ success: false, requestId: 4, error: expect.stringContaining('JSON') });
  });
});
