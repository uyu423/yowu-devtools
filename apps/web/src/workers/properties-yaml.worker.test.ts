import { describe, expect, it, vi } from 'vitest';
import './properties-yaml.worker';

const handler = self.onmessage as unknown as (event: { data: object }) => void;
self.onmessage = null;

function send(data: object) {
  const reply = vi.fn();
  vi.stubGlobal('postMessage', reply);
  handler({ data });
  expect(reply).toHaveBeenCalledOnce();
  return reply.mock.calls[0][0] as object;
}

const REQUEST = { direction: 'properties2yaml', indent: 2, asciiOnly: false };

describe('properties and YAML worker', () => {
  it('answers with the text and warnings for the same request', () => {
    expect(send({ ...REQUEST, source: 'a=1\na=2', requestId: 3 })).toEqual({
      success: true,
      requestId: 3,
      output: 'a: 2\n',
      warnings: [{ code: 'duplicateKey', line: 2, key: 'a' }],
    });
  });

  it('answers after an unexpected error', () => {
    expect(send({ ...REQUEST, source: null, requestId: 4 })).toEqual({
      success: false,
      requestId: 4,
      error: expect.stringContaining('TypeError'),
    });
  });
});
