import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EXTENSION_ID } from '@/lib/extension';
import { renderApp } from '@/test/renderApp';
import { CorsModal } from './CorsModal';

function setup(props: Partial<Parameters<typeof CorsModal>[0]> = {}) {
  const onClose = vi.fn();
  const onRetryWithExtension = vi.fn();
  const { user } = renderApp(
    <CorsModal
      isOpen
      onClose={onClose}
      onRetryWithExtension={onRetryWithExtension}
      extensionStatus="connected"
      targetUrl="https://api.test/users"
      {...props}
    />
  );
  return { user, onClose, onRetryWithExtension };
}

const retry = () => screen.getByRole('button', { name: 'Retry with Extension' });
const remember = () => screen.getByRole('checkbox');

describe('CorsModal', () => {
  it('shows nothing while closed', () => {
    setup({ isOpen: false });
    expect(screen.queryByText('CORS Error Detected')).toBeNull();
  });

  it('retries and remembers the origin by default', async () => {
    const { user, onRetryWithExtension } = setup();
    expect(
      screen.getByText('Automatically use extension for https://api.test')
    ).toBeTruthy();
    expect(remember().getAttribute('aria-checked')).toBe('true');
    await user.click(retry());
    expect(onRetryWithExtension).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('does not remember the origin when that is unchecked', async () => {
    const { user, onRetryWithExtension } = setup({
      extensionStatus: 'permission-required',
    });
    await user.click(remember());
    await user.click(retry());
    expect(onRetryWithExtension).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('toggles the choice with Space and Enter only', () => {
    setup();
    fireEvent.keyDown(remember(), { key: ' ' });
    expect(remember().getAttribute('aria-checked')).toBe('false');
    fireEvent.keyDown(remember(), { key: 'a' });
    expect(remember().getAttribute('aria-checked')).toBe('false');
    fireEvent.keyDown(remember(), { key: 'Enter' });
    expect(remember().getAttribute('aria-checked')).toBe('true');
  });

  it.each([undefined, 'not a url'])(
    'has nothing to remember for the address %s',
    (targetUrl) => {
      setup({ targetUrl });
      expect(screen.queryByRole('checkbox')).toBeNull();
      expect(retry()).toBeTruthy();
    }
  );

  it('offers the installation when the extension is missing', () => {
    setup({ extensionStatus: 'not-installed' });
    expect(screen.queryByRole('button', { name: 'Retry with Extension' })).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(
      screen
        .getByRole('link', { name: 'Install Chrome Extension' })
        .getAttribute('href')
    ).toMatch(new RegExp(`^https://chromewebstore\\.google\\.com/.*${EXTENSION_ID}$`));
  });

  it('closes from Cancel and the backdrop, but not from its content', async () => {
    const { user, onClose } = setup();
    await user.click(screen.getByText('CORS Error Detected'));
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    // The backdrop has no role or text of its own
    await user.click(document.querySelector('.fixed.inset-0')!);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('is a named dialog that takes the focus and closes with Escape', async () => {
    const { user, onClose } = setup();
    const dialog = screen.getByRole('dialog', { name: 'CORS Error Detected' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(dialog);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps Tab inside', async () => {
    // Without a checkbox: inside an element, jsdom finds tabindex after all buttons
    const { user } = setup({ targetUrl: undefined });
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(retry());
    await user.tab();
    expect(document.activeElement).not.toBe(retry());
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });

  it('explains on mobile that extensions are unavailable', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('iPhone');
    const { user, onClose } = setup();
    expect(
      screen.getByText('Chrome extensions are not available on mobile devices')
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retry with Extension' })).toBeNull();
    expect(screen.queryByRole('link', { name: /Install/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'OK' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
