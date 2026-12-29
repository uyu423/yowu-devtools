import { act, renderHook, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSidebarCollapse } from '@/hooks/useSidebarCollapse';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { AppLayout } from './AppLayout';

const renderLayout = () =>
  renderApp(
    <AppLayout>
      <p>Page content</p>
    </AppLayout>
  );

/** The sidebar slides in from the left on small screens */
const isMenuOpen = () =>
  screen
    .getByRole('navigation')
    .closest('.fixed')!
    .classList.contains('translate-x-0');
const menuButton = () => {
  const header = screen
    .getAllByText("Yowu's DevTools")
    .find((element) => element.tagName === 'SPAN')!.parentElement!;
  return within(header).getByRole('button');
};

// The collapse state is shared by the whole page
afterEach(() => {
  const { result } = renderHook(() => useSidebarCollapse());
  act(() => result.current.setCollapsed(false));
});

describe('AppLayout', () => {
  it('shows the page content in the main landmark', () => {
    renderLayout();
    expect(
      within(screen.getByRole('main')).getByText('Page content')
    ).toBeTruthy();
  });

  it('opens the mobile menu and closes it when a tool is chosen', async () => {
    const { user, location } = renderLayout();
    expect(isMenuOpen()).toBe(false);
    await user.click(menuButton());
    expect(isMenuOpen()).toBe(true);
    await user.click(screen.getByText('Hash Generator'));
    expect(isMenuOpen()).toBe(false);
    expect(location().pathname).toBe('/hash/');
  });

  it('names the menu button and tells whether the menu is open', async () => {
    const { user } = renderLayout();
    const button = screen.getByRole('button', { name: 'Open menu' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await user.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('closes the mobile menu with a click on the backdrop', async () => {
    const { user, container } = renderLayout();
    await user.click(menuButton());
    await user.click(container.querySelector('.fixed.inset-0')!);
    expect(isMenuOpen()).toBe(false);
    expect(container.querySelector('.fixed.inset-0')).toBeNull();
  });

  describe('mobile menu focus', () => {
    const panel = () =>
      screen.getByRole('navigation').closest<HTMLElement>('.fixed')!;

    /** Simulates a screen that can cross the desktop breakpoint */
    function stubScreen(isDesktop: boolean) {
      const listeners = new Set<() => void>();
      let matches = isDesktop;
      vi.stubGlobal('matchMedia', (query: string) => ({
        get matches() {
          return query === '(min-width: 1024px)' && matches;
        },
        addEventListener: (_type: string, listener: () => void) =>
          listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) =>
          listeners.delete(listener),
      }));
      return (next: boolean) =>
        act(() => {
          matches = next;
          listeners.forEach((listener) => listener());
        });
    }

    it('cannot be reached while closed', async () => {
      const { user } = renderLayout();
      expect(panel().hasAttribute('inert')).toBe(true);
      await user.click(menuButton());
      expect(panel().hasAttribute('inert')).toBe(false);
      await user.click(screen.getByRole('button', { name: 'Close menu' }));
      expect(panel().hasAttribute('inert')).toBe(true);
    });

    it('moves the focus into the menu, keeps it there and returns it', async () => {
      const { user } = renderLayout();
      const opener = menuButton();
      await user.click(opener);
      const dialog = screen.getByRole('dialog', { name: "Yowu's DevTools" });
      expect(dialog).toBe(panel());
      expect(document.activeElement).toBe(dialog);

      await user.tab({ shift: true });
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: 'Dark Mode' })
      );
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);

      await user.keyboard('{Escape}');
      expect(isMenuOpen()).toBe(false);
      expect(document.activeElement).toBe(opener);
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('returns the focus after choosing a tool', async () => {
      const { user } = renderLayout();
      const opener = menuButton();
      await user.click(opener);
      await user.click(screen.getByText('Hash Generator'));
      expect(document.activeElement).toBe(opener);
    });

    it.each([
      ['Settings', 'Local storage manager'],
      ['Select Language English', '한국어'],
    ])('closes only the open "%s" list with Escape', async (name, item) => {
      const { user } = renderLayout();
      await user.click(menuButton());
      await user.click(screen.getByRole('button', { name }));
      expect(screen.getByText(item)).toBeTruthy();
      await user.keyboard('{Escape}');
      expect(screen.queryByText(item)).toBeNull();
      expect(isMenuOpen()).toBe(true);
      await user.keyboard('{Escape}');
      expect(isMenuOpen()).toBe(false);
    });

    it('never blocks or traps the sidebar on a desktop screen', async () => {
      const resizeTo = stubScreen(true);
      const { user } = renderLayout();
      expect(panel().hasAttribute('inert')).toBe(false);

      resizeTo(false);
      expect(panel().hasAttribute('inert')).toBe(true);
      await user.click(menuButton());
      expect(screen.getByRole('dialog')).toBe(panel());

      resizeTo(true);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(panel().hasAttribute('inert')).toBe(false);
    });
  });

  it('shows only icons when the saved state is collapsed', () => {
    const { result } = renderHook(() => useSidebarCollapse());
    renderLayout();
    expect(screen.getByText('Hash Generator')).toBeTruthy();
    act(() => result.current.toggleCollapse());
    expect(screen.queryByText('Hash Generator')).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.common.sidebarCollapsed)).toBe(
      'true'
    );
  });
});
