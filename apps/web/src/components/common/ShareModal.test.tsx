import { screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { ShareModal } from './ShareModal';

function renderModal(props: Partial<Parameters<typeof ShareModal>[0]> = {}) {
  const onClose = vi.fn();
  const onConfirm = vi.fn();
  const view = renderApp(
    <ShareModal
      isOpen
      onClose={onClose}
      onConfirm={onConfirm}
      includedFields={['input', 'mode']}
      toolName="JSON Viewer"
      {...props}
    />
  );
  return { onClose, onConfirm, ...view };
}

describe('ShareModal', () => {
  it('renders nothing while closed', () => {
    renderModal({ isOpen: false });
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('names the tool and lists what the link contains', () => {
    renderModal();
    expect(
      screen.getByRole('heading', { name: 'Share JSON Viewer' })
    ).toBeTruthy();
    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent)
    ).toEqual(['input', 'mode']);
    expect(screen.queryByText('Excluded (UI-only):')).toBeNull();
    expect(screen.queryByText('Sensitive Data Warning')).toBeNull();
    expect(screen.queryByText('Share Link Too Long')).toBeNull();
  });

  it('marks excluded fields as not shared', () => {
    renderModal({ excludedFields: ['search'] });
    expect(screen.getByText('Excluded (UI-only):')).toBeTruthy();
    expect(screen.getByText('search').closest('li')?.textContent).toBe(
      'search (not shared)'
    );
  });

  it('warns about sensitive data but still allows sharing', async () => {
    const { user, onConfirm } = renderModal({ isSensitive: true });
    expect(screen.getByText('Sensitive Data Warning')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Copy Link' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('makes sharing without secrets the main of two choices', async () => {
    const { user, onConfirm } = renderModal({
      secrets: [
        { name: 'Authorization', kind: 'header' },
        { name: 'token', kind: 'parameter' },
        { name: 'token', kind: 'body' },
      ],
    });
    const dialog = screen.getByRole('dialog', { name: 'Share JSON Viewer' });
    // Read with the title; Enter shares nothing before the user moves on
    const description = document.getElementById(
      dialog.getAttribute('aria-describedby')!
    );
    expect(description?.textContent).toMatch(/passwords, keys, tokens or cookies/);
    expect(document.activeElement).toBe(dialog);
    await user.keyboard('{Enter}');
    expect(onConfirm).not.toHaveBeenCalled();

    const items = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(items.slice(0, 3)).toEqual([
      'Authorization (header)',
      'token (parameter)',
      'token (body)',
    ]);
    const without = screen.getByRole('button', { name: 'Copy without secrets' });
    const included = screen.getByRole('button', { name: 'Copy with secrets' });
    expect(without.className).toContain('bg-primary');
    expect(included.className).not.toContain('bg-primary');
    expect(screen.queryByRole('button', { name: 'Copy Link' })).toBeNull();

    await user.click(without);
    expect(onConfirm).toHaveBeenLastCalledWith(false);
    await user.click(included);
    expect(onConfirm).toHaveBeenLastCalledWith(true);
  });

  it('offers to generate a link on mobile', async () => {
    const { user, onConfirm } = renderModal({ isMobile: true });
    expect(screen.queryByRole('button', { name: 'Copy Link' })).toBeNull();
    await user.click(
      screen.getByRole('button', { name: 'Generate Share Link' })
    );
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('blocks sharing and states the limit when the link is too long', async () => {
    const { user, onConfirm } = renderModal({
      isUrlTooLong: true,
      urlLength: 12345,
      maxUrlLength: 9000,
    });
    expect(
      screen.getByText(/too long \(12,345 characters, max 9,000\)/)
    ).toBeTruthy();
    const copy = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Copy Link',
    });
    expect(copy.disabled).toBe(true);
    await user.click(copy);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('says when only the minimum length of a very long link is known', () => {
    renderModal({
      isUrlTooLong: true,
      isUrlLengthMinimum: true,
      urlLength: 12345,
      maxUrlLength: 9000,
    });
    expect(screen.getByText(/\(> 12,345 characters, max 9,000\)/)).toBeTruthy();
  });

  it('falls back to the default limit when no lengths are given', () => {
    renderModal({ isUrlTooLong: true });
    expect(screen.getByText(/0 characters, max 8,000/)).toBeTruthy();
  });

  it('is a named dialog with a named close button', async () => {
    const { user, onClose } = renderModal();
    const dialog = screen.getByRole('dialog', { name: 'Share JSON Viewer' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes with Escape and returns the focus', async () => {
    function Host() {
      const [isOpen, setIsOpen] = useState(false);
      return (
        <>
          <button onClick={() => setIsOpen(true)}>Share</button>
          <ShareModal
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            onConfirm={() => {}}
            includedFields={[]}
            toolName="JSON Viewer"
          />
        </>
      );
    }
    const { user } = renderApp(<Host />);
    const opener = screen.getByRole('button', { name: 'Share' });
    await user.click(opener);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('closes with Cancel or a click outside, not a click inside', async () => {
    const { user, onClose, onConfirm } = renderModal();
    await user.click(screen.getByRole('heading'));
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(document.querySelector('.fixed.inset-0')!);
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
