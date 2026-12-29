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

// Importing the app can take over 20 s on a busy machine
it('starts the services and shows the page for the current address', { timeout: 120_000 }, async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  window.history.replaceState(null, '', '/ko-KR/url/');
  const root = document.createElement('div');
  root.id = 'root';
  // What the build puts into the page
  root.innerHTML = '<main id="static-content"><h1>static</h1></main>';
  document.body.append(root);

  await act(() => import('./main'));
  // The texts and the tool are separate files
  await screen.findByRole('button', { name: '도구 초기화' }, { timeout: 60_000 });

  expect(startAnalytics).toHaveBeenCalledOnce();
  expect(startPwa).toHaveBeenCalledOnce();
  expect(root.contains(screen.getByRole('main'))).toBe(true);
  expect(document.getElementById('static-content')).toBeNull();
  expect(root.querySelectorAll('h1')).toHaveLength(1);
  expect(document.title).toBe("URL 인코딩 디코딩 변환기 | Yowu's DevTools");
  expect(document.documentElement.lang).toBe('ko-KR');
});
