import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useCorsAllowlist } from '@/hooks/useCorsAllowlist';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { AllowedOrigins } from './AllowedOrigins';

const KEY = STORAGE_KEYS.apiTester.corsAllowlist;

function Harness() {
  return <AllowedOrigins allowlist={useCorsAllowlist()} />;
}

async function open(origins: string[]) {
  localStorage.setItem(KEY, JSON.stringify(origins));
  const { user } = renderApp(<Harness />);
  await user.click(screen.getByRole('button', { name: 'Allowed Origins' }));
  return { user, dialog: screen.getByRole('dialog', { name: 'Allowed Origins' }) };
}
const listed = (dialog: HTMLElement) =>
  within(dialog)
    .queryAllByRole('listitem')
    .map((item) => item.firstChild!.textContent);

describe('AllowedOrigins', () => {
  it('lists the origins and removes one, with the focus still in the dialog', async () => {
    const { user, dialog } = await open(['https://b.dev', 'https://a.dev:8443']);
    expect(listed(dialog)).toEqual(['https://a.dev:8443', 'https://b.dev']);
    await user.click(screen.getByRole('button', { name: 'Remove https://b.dev' }));
    expect(listed(dialog)).toEqual(['https://a.dev:8443']);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(['https://a.dev:8443']);
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('removes all of them and says when the list is filled again', async () => {
    const { user, dialog } = await open(['https://a.dev', 'https://b.dev']);
    await user.click(screen.getByRole('button', { name: 'Remove all' }));
    expect(listed(dialog)).toEqual([]);
    expect(within(dialog).getByText(/^No origins yet/)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual([]);
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
