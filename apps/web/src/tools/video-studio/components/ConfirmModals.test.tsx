import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { enUS } from '@/i18n';
import { CancelConfirmModal, LeaveConfirmModal } from '.';

const t = (key: string) =>
  key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], enUS) as string;

describe.each([
  ['CancelConfirmModal', CancelConfirmModal, 'Cancel Processing?', 'Continue', 'Cancel Processing'],
  ['LeaveConfirmModal', LeaveConfirmModal, 'Leave Page?', 'Stay on Page', 'Leave Page'],
])('%s', (_, Modal, title, dismiss, confirm) => {
  const setup = (isOpen = true) => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const view = render(
      <Modal isOpen={isOpen} onConfirm={onConfirm} onCancel={onCancel} t={t} />
    );
    return { onConfirm, onCancel, user: userEvent.setup(), ...view };
  };

  it('shows nothing and ignores Escape while closed', async () => {
    const { user, onCancel } = setup(false);
    expect(screen.queryByText(title)).toBeNull();
    await user.keyboard('{Escape}');
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('confirms only through the confirm button', async () => {
    const { user, onConfirm, onCancel } = setup();
    expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: confirm }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('dismisses with the button, the close icon, the backdrop or Escape', async () => {
    const { user, onConfirm, onCancel } = setup();
    // The safe answer has the focus
    expect(document.activeElement).toBe(screen.getByRole('button', { name: dismiss }));
    await user.click(screen.getByRole('button', { name: dismiss }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(document.querySelector('.fixed.inset-0')!);
    await user.keyboard('a');
    expect(onCancel).toHaveBeenCalledTimes(3);
    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(4);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
