import { act, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { startAnalytics } from '@/lib/analytics';
import { startPwa } from '@/lib/pwa';

vi.mock('@/lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/analytics')>()),
  startAnalytics: vi.fn(),
}));
vi.mock('@/lib/pwa', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/pwa')>()),
  startPwa: vi.fn(),
}));

// Importing main loads every tool, which takes over 20 s on a busy machine
it('starts the services and shows the page for the current address', { timeout: 120_000 }, async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  window.history.replaceState(null, '', '/ko-KR/url/');
  const root = document.createElement('div');
  root.id = 'root';
  document.body.append(root);

  await act(() => import('./main'));

  expect(startAnalytics).toHaveBeenCalledOnce();
  expect(startPwa).toHaveBeenCalledOnce();
  expect(root.contains(screen.getByRole('main'))).toBe(true);
  expect(document.title).toContain('URL');
  expect(document.documentElement.lang).toBe('ko-KR');
});
