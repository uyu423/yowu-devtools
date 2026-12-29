import { expect, it, vi } from 'vitest';

it('answers with the comparison and hands over its arrays', async () => {
  await import('./api-diff.worker');
  const handler = self.onmessage as unknown as (event: { data: object }) => void;
  self.onmessage = null;
  const reply = vi.fn();
  vi.stubGlobal('postMessage', reply);

  handler({ data: { a: '{"v":[1]}', b: '<p>', requestId: 3 } });
  handler({ data: { a: '{"v":[1]}', b: '{"v":[2]}', requestId: 4 } });
  const [first, second] = reply.mock.calls.map(([response, options]) => ({
    received: structuredClone(response, options),
    response,
  }));
  expect(first.received).toMatchObject({
    success: true,
    requestId: 3,
    isSame: false,
    differences: [{ path: '(raw)', textA: '"{"v":[1]}"', textB: '"<p>"' }],
    bodyB: null,
  });
  expect(second.received).toMatchObject({
    requestId: 4,
    differences: [{ path: 'v[0]', textA: '1', textB: '2' }],
  });
  expect([...second.received.bodyA.marks]).toEqual([0, 0, 1, 0, 0]);
  expect(second.response.bodyA.marks).toHaveLength(0);
  expect(second.response.bodyB.lines.starts).toHaveLength(0);
});
