import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS, buildToolStateKey } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { StorageManagerModal } from './StorageManagerModal';

const JSON_KEY = buildToolStateKey('json');
const JSON_UI_KEY = 'yowu-devtools:json:ui:split';
const YAML_KEY = buildToolStateKey('yaml');
const SHARE_KEY = STORAGE_KEYS.share.extensionGrantedOrigins;

function renderModal(isOpen = true) {
  const onClose = vi.fn();
  const view = renderApp(
    <StorageManagerModal isOpen={isOpen} onClose={onClose} />
  );
  return { onClose, ...view };
}

/** The card of a group, found by its delete button */
const group = (label: string) =>
  screen
    .getAllByRole('button', { name: 'Delete menu data' })
    .map((button) => button.closest<HTMLElement>('.rounded-lg')!)
    .find((card) => within(card).queryAllByText(label).length > 0)!;
const entry = (key: string) =>
  screen.getByText(key).closest<HTMLElement>('.grid')!;
const groupLabels = () =>
  screen
    .getAllByRole('button', { name: 'Delete menu data' })
    .map((button) => button.previousElementSibling?.firstChild?.textContent);

beforeEach(() => {
  localStorage.setItem(STORAGE_KEYS.common.theme, 'light');
  localStorage.setItem(JSON_KEY, '{"a":1}');
  localStorage.setItem(JSON_UI_KEY, '');
  localStorage.setItem(YAML_KEY, 'x'.repeat(2048));
  localStorage.setItem(SHARE_KEY, '[]');
  localStorage.setItem('old-key', 'legacy');
});

describe('inspecting', () => {
  it('renders nothing while closed', () => {
    renderModal(false);
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('groups entries by owner in a fixed order', () => {
    renderModal();
    expect(groupLabels()).toEqual([
      'Common settings',
      'Shared cache',
      'Legacy / other',
      'Tool: JSON Viewer',
      'Tool: YAML Converter',
    ]);
    expect(within(group('Tool: JSON Viewer')).getByText('2 · 7 B')).toBeTruthy();
    expect(within(group('Legacy / other')).getByText('old-key')).toBeTruthy();
  });

  it('shows value, empty marker, shortened long values and sizes', () => {
    localStorage.setItem(buildToolStateKey('hash'), 'é'.repeat(700_000));
    renderModal();
    expect(within(entry(JSON_KEY)).getByText('{"a":1}')).toBeTruthy();
    expect(within(entry(JSON_KEY)).getByText('7 B')).toBeTruthy();
    expect(within(entry(JSON_UI_KEY)).getByText('(empty)')).toBeTruthy();
    expect(
      within(entry(YAML_KEY)).getByText(`${'x'.repeat(400)}…`)
    ).toBeTruthy();
    expect(within(entry(YAML_KEY)).getByText('2.0 KB')).toBeTruthy();
    // Counted in bytes, not characters
    expect(
      within(entry(buildToolStateKey('hash'))).getByText('1.3 MB')
    ).toBeTruthy();
  });

  it('labels data of an unknown tool with its id', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('yowu-devtools:retired-tool:state', '1');
    localStorage.setItem('yowu-devtools::state', '1');
    renderModal();
    expect(groupLabels()).toEqual(
      expect.arrayContaining(['Tool: retired-tool', 'Tool: general'])
    );
  });

  it('filters by group and updates the summary', async () => {
    const { user } = renderModal();
    await user.click(screen.getByRole('button', { name: 'All menus' }));
    await user.click(screen.getByRole('option', { name: 'Tool: JSON Viewer' }));

    expect(groupLabels()).toEqual(['Tool: JSON Viewer']);
    expect(screen.getByText('2 items · 7 B')).toBeTruthy();
    expect(screen.queryByText(YAML_KEY)).toBeNull();
  });

  it('shows entries written after opening once refreshed', async () => {
    const { user } = renderModal();
    localStorage.setItem('added-later', '1');
    expect(screen.queryByText('added-later')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(screen.getByText('added-later')).toBeTruthy();
  });

  it('says so when storage is empty', async () => {
    const { user } = renderModal();
    localStorage.clear();
    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(screen.getByText('No local storage entries found.')).toBeTruthy();
    expect(screen.getByText('0 items · 0 B')).toBeTruthy();
  });
});

describe('deleting', () => {
  it('deletes a single key after confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { user } = renderModal();
    await user.click(
      within(entry(JSON_KEY)).getByRole('button', { name: 'Delete key' })
    );
    expect(confirm.mock.calls[0][0]).toContain(`"${JSON_KEY}"`);
    expect(localStorage.getItem(JSON_KEY)).toBeNull();
    expect(screen.queryByText(JSON_KEY)).toBeNull();
    expect(localStorage.getItem(JSON_UI_KEY)).toBe('');
  });

  it('deletes only the chosen group after confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { user } = renderModal();
    await user.click(
      within(group('Tool: JSON Viewer')).getByRole('button', {
        name: 'Delete menu data',
      })
    );
    expect(confirm.mock.calls[0][0]).toContain(
      'all 2 items for "Tool: JSON Viewer"'
    );
    expect(localStorage.getItem(JSON_KEY)).toBeNull();
    expect(localStorage.getItem(JSON_UI_KEY)).toBeNull();
    expect(localStorage.getItem(YAML_KEY)).not.toBeNull();
    expect(groupLabels()).not.toContain('Tool: JSON Viewer');
  });

  it('keeps everything when the confirmation is refused', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { user } = renderModal();
    await user.click(
      within(entry(JSON_KEY)).getByRole('button', { name: 'Delete key' })
    );
    await user.click(
      within(group('Tool: YAML Converter')).getByRole('button', {
        name: 'Delete menu data',
      })
    );
    expect(localStorage.getItem(JSON_KEY)).toBe('{"a":1}');
    expect(localStorage.getItem(YAML_KEY)).toHaveLength(2048);
    expect(screen.getByText(JSON_KEY)).toBeTruthy();
  });
});

describe('closing', () => {
  it('closes with the close button, Escape and a click outside', async () => {
    const { user, onClose } = renderModal();
    await user.keyboard('a');
    await user.click(screen.getByRole('heading'));
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
    await user.click(document.body.querySelector('.fixed.inset-0')!);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
