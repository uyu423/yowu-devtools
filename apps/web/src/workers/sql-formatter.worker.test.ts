import { describe, expect, it, vi } from 'vitest';
import './sql-formatter.worker';

const handler = self.onmessage as unknown as (event: { data: object }) => void;
self.onmessage = null;

function send(data: object) {
  const reply = vi.fn();
  vi.stubGlobal('postMessage', reply);
  handler({ data });
  expect(reply).toHaveBeenCalledOnce();
  return reply.mock.calls[0][0] as object;
}

const REQUEST = {
  mode: 'format',
  source: 'select 1',
  parameters: '',
  dialect: 'mysql',
  indent: '2',
  keywordCase: 'upper',
  isPretty: true,
};

describe('SQL formatter worker', () => {
  it('answers with statements for the same request', () => {
    expect(send({ ...REQUEST, requestId: 3 })).toEqual({
      success: true,
      requestId: 3,
      statements: [{ sql: 'SELECT\n  1', line: 1, warnings: [] }],
    });
  });

  it('sends a known problem as a code, which the page translates', () => {
    expect(send({ ...REQUEST, source: "select\n'a", requestId: 4 })).toEqual({
      success: true,
      requestId: 4,
      statements: [],
      problem: { code: 'unclosed', line: 2 },
    });
  });

  it('answers after an unexpected error', () => {
    expect(send({ ...REQUEST, source: null, requestId: 5 })).toEqual({
      success: false,
      requestId: 5,
      error: expect.stringContaining('TypeError'),
    });
  });
});
