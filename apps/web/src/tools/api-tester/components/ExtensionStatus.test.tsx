import { act, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { EXTENSION_STORE_URL } from '../constants';
import { ExtensionStatus } from './ExtensionStatus';

const MOBILE_HINT = 'Chrome extensions are not available on mobile devices';

describe('ExtensionStatus', () => {
  beforeEach(() => {
    vi.stubGlobal('innerWidth', 1280);
  });

  it.each([
    ['checking', 'Checking...', 'Verifying extension connection. Please wait...'],
    ['permission-required', 'Permission Required', /needs permission for this domain/],
    ['connected', 'CORS Bypass Ready', /Extension connected and ready!/],
  ] as const)('explains the state %s', async (status, label, hint) => {
    const onRetry = vi.fn();
    const { user } = renderApp(<ExtensionStatus status={status} onRetry={onRetry} />);
    await user.hover(screen.getByRole('button', { name: label }));
    expect(screen.getByText(hint)).toBeTruthy();
    // There is nothing to retry or install in these states
    await user.click(screen.getByRole('button', { name: label }));
    expect(onRetry).not.toHaveBeenCalled();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('offers retry and installation when the extension is missing', async () => {
    const onRetry = vi.fn();
    const { user } = renderApp(
      <ExtensionStatus status="not-installed" onRetry={onRetry} />
    );
    await user.click(screen.getByRole('button', { name: 'Not Connected' }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(
      screen.getByRole('link', { name: 'Install Extension' }).getAttribute('href')
    ).toBe(EXTENSION_STORE_URL);
  });

  it('shows a disabled badge with a reason on phones', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android');
    const { user } = renderApp(<ExtensionStatus status="not-installed" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    await user.hover(screen.getByText('Not Connected'));
    expect(screen.getByText(MOBILE_HINT)).toBeTruthy();
  });

  it('follows changes of the window width', () => {
    renderApp(<ExtensionStatus status="connected" />);
    expect(screen.getByRole('button', { name: 'CORS Bypass Ready' })).toBeTruthy();
    vi.stubGlobal('innerWidth', 500);
    act(() => void window.dispatchEvent(new Event('resize')));
    expect(screen.queryByRole('button', { name: 'CORS Bypass Ready' })).toBeNull();
  });
});
