import { screen, within } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS, buildToolStateKey } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { StorageManagerModal } from './StorageManagerModal';

const JSON_KEY = buildToolStateKey('json');
const JSON_UI_KEY = 'yowu-devtools:json:ui:split';
const YAML_KEY = buildToolStateKey('yaml');
/** Written until v1.18.0; browsers of users still have it */
const SHARE_KEY = 'yowu-devtools:share:extension:granted-origins';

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
    expect(within(entry(YAML_KEY)).getByText('2 KB')).toBeTruthy();
    // Counted in bytes, not characters
    expect(
      within(entry(buildToolStateKey('hash'))).getByText('1.34 MB')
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
    await user.click(menuSelect());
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

type User = ReturnType<typeof renderModal>['user'];
/** The question that stands above the manager before something is deleted */
const question = () =>
  screen.queryByRole('dialog', { name: 'Delete saved data?' });
const answer = (user: User, name: string) =>
  user.click(within(question()!).getByRole('button', { name }));
const menuSelect = () => screen.getByRole('button', { name: 'Menu All menus' });

describe('deleting', () => {
  it('deletes a single key after confirmation', async () => {
    const { user } = renderModal();
    await user.click(
      within(entry(JSON_KEY)).getByRole('button', { name: 'Delete key' })
    );
    expect(question()!.textContent).toContain(`"${JSON_KEY}"`);
    expect(localStorage.getItem(JSON_KEY)).toBe('{"a":1}');
    await answer(user, 'Delete key');
    expect(question()).toBeNull();
    expect(localStorage.getItem(JSON_KEY)).toBeNull();
    expect(screen.queryByText(JSON_KEY)).toBeNull();
    expect(localStorage.getItem(JSON_UI_KEY)).toBe('');
    // The button that opened the question is gone
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });

  it('deletes only the chosen group after confirmation', async () => {
    const { user } = renderModal();
    await user.click(
      within(group('Tool: JSON Viewer')).getByRole('button', {
        name: 'Delete menu data',
      })
    );
    expect(question()!.textContent).toContain(
      'all 2 items for "Tool: JSON Viewer"'
    );
    await answer(user, 'Delete menu data');
    expect(localStorage.getItem(JSON_KEY)).toBeNull();
    expect(localStorage.getItem(JSON_UI_KEY)).toBeNull();
    expect(localStorage.getItem(YAML_KEY)).not.toBeNull();
    expect(groupLabels()).not.toContain('Tool: JSON Viewer');
  });

  it('keeps everything when the confirmation is refused', async () => {
    const { user, onClose } = renderModal();
    await user.click(
      within(entry(JSON_KEY)).getByRole('button', { name: 'Delete key' })
    );
    await answer(user, 'Cancel');
    await user.click(
      within(group('Tool: YAML Converter')).getByRole('button', {
        name: 'Delete menu data',
      })
    );
    await user.keyboard('{Escape}');
    expect(question()).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(localStorage.getItem(JSON_KEY)).toBe('{"a":1}');
    expect(localStorage.getItem(YAML_KEY)).toHaveLength(2048);
    expect(screen.getByText(JSON_KEY)).toBeTruthy();
  });
});

describe('deleting what is shown', () => {
  const showOnlyYaml = async (user: User) => {
    await user.click(menuSelect());
    await user.click(
      screen.getByRole('option', { name: 'Tool: YAML Converter' })
    );
  };

  it.each(['Delete menu data', 'Delete key'])(
    'shows all menus again once the filtered one is empty: %s',
    async (name) => {
      const { user } = renderModal();
      await showOnlyYaml(user);
      await user.click(screen.getByRole('button', { name }));
      await answer(user, name);
      expect(menuSelect()).toBeTruthy();
      expect(groupLabels()).toHaveLength(4);
    }
  );

  it('shows a key with replacement patterns unchanged', async () => {
    const key = "a$&b$'c";
    localStorage.setItem(key, '1');
    const { user } = renderModal();
    await user.click(
      within(entry(key)).getByRole('button', { name: 'Delete key' })
    );
    expect(
      within(question()!).getByText(
        `Delete "${key}"? This action cannot be undone.`
      )
    ).toBeTruthy();
  });

  it('shows a menu name with replacement patterns unchanged', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('yowu-devtools:x$&y:state', '1');
    const { user } = renderModal();
    await user.click(
      within(group('Tool: x$&y')).getByRole('button', {
        name: 'Delete menu data',
      })
    );
    expect(question()!.textContent).toContain('"Tool: x$&y"');
  });
});

describe('opening again', () => {
  function Page() {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <>
        <button onClick={() => setIsOpen(true)}>open</button>
        <StorageManagerModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
      </>
    );
  }

  it('reads the storage again, shows all menus and returns the focus', async () => {
    const { user } = renderApp(<Page />);
    const opener = screen.getByRole('button', { name: 'open' });
    await user.click(opener);
    await user.click(menuSelect());
    await user.click(screen.getByRole('option', { name: 'Tool: JSON Viewer' }));
    expect(groupLabels()).toEqual(['Tool: JSON Viewer']);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);

    localStorage.setItem('added-later', '1');
    await user.click(opener);
    expect(menuSelect()).toBeTruthy();
    expect(groupLabels()).toHaveLength(5);
    expect(screen.getByText('added-later')).toBeTruthy();
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });
});

describe('closing', () => {
  it('closes only the open menu list with the first Escape', async () => {
    const { user, onClose } = renderModal();
    await user.click(menuSelect());
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('is a named dialog that keeps the focus inside', async () => {
    const { user } = renderModal();
    const dialog = screen.getByRole('dialog', { name: 'Local storage manager' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(
      screen.getAllByRole('button', { name: 'Delete key' }).at(-1)
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Refresh' })
    );
  });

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
