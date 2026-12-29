import { expect, it, vi } from 'vitest';

it('listens before the router, whichever tool is opened first', async () => {
  const listen = vi.spyOn(window, 'addEventListener');
  // Without a tool: those are loaded later than the router starts
  await import('@/App');
  const events = listen.mock.calls.map(([type]) => type);
  expect(events.filter((type) => type === 'popstate')).toHaveLength(1);

  const { setPopStateGuard } = await import('./popStateGuard');
  const guard = vi.fn();
  setPopStateGuard(guard);
  window.dispatchEvent(new PopStateEvent('popstate'));
  expect(guard).toHaveBeenCalledTimes(1);
  setPopStateGuard(null);
  window.dispatchEvent(new PopStateEvent('popstate'));
  expect(guard).toHaveBeenCalledTimes(1);
});
