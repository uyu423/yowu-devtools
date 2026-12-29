import { act, renderHook, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { CommandPalette } from '@/components/common/CommandPalette';
import { useSidebarCollapse } from '@/hooks/useSidebarCollapse';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { stubScreen } from '@/test/stubScreen';
import { AppLayout } from './AppLayout';

/** The layout with the command palette, as in the app */
function Shell() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  return (
    <>
      <AppLayout onOpenSearch={() => setIsOpen(true)}>
        <p>Page content</p>
        <button onClick={() => navigate('/yaml/')}>Related tool</button>
      </AppLayout>
      <CommandPalette isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
const renderLayout = (entry = '/') => renderApp(<Shell />, entry);

/** The sidebar slides in from the left on small screens */
const panel = () => screen.getByRole('navigation').closest<HTMLElement>('.fixed')!;
const isMenuOpen = () => panel().classList.contains('translate-x-0');
const header = () => within(screen.getByRole('banner'));
const menuButton = () => header().getByRole('button', { name: 'Open menu' });
const main = () => screen.getByRole('main');

// The collapse state is shared by the whole page
afterEach(() => {
  const { result } = renderHook(() => useSidebarCollapse());
  act(() => result.current.setCollapsed(false));
});

describe('AppLayout', () => {
  it('shows the page content in the main landmark', () => {
    renderLayout();
    expect(within(main()).getByText('Page content')).toBeTruthy();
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
    const button = menuButton();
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

  it('leads home from the top bar of small screens', async () => {
    const { user, location } = renderLayout('/ko-KR/json/');
    await user.click(
      header().getByRole('link', { name: "Yowu's DevTools" })
    );
    expect(location().pathname).toBe('/ko-KR/');
  });

  describe('skip link', () => {
    it('is the first stop and moves the focus without changing the address', async () => {
      const { user, location } = renderLayout('/json/');
      await user.tab();
      const link = screen.getByRole('link', { name: 'Skip to content' });
      expect(document.activeElement).toBe(link);
      expect(link.getAttribute('href')).toBe(`#${main().id}`);
      await user.keyboard('{Enter}');
      expect(document.activeElement).toBe(main());
      expect(location().hash).toBe('');
      expect(window.location.hash).toBe('');
      await user.tab();
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: 'Related tool' })
      );
    });
  });

  describe('search', () => {
    const field = () => screen.queryByRole('combobox', { name: 'Search tools' });

    it('opens from the top bar and returns the focus', async () => {
      const { user } = renderLayout();
      const button = header().getByRole('button', { name: 'Search tools' });
      await user.click(button);
      expect(document.activeElement).toBe(field());
      await user.keyboard('{Escape}');
      expect(field()).toBeNull();
      expect(document.activeElement).toBe(button);
    });

    it('takes the place of the open menu', async () => {
      const { user } = renderLayout();
      await user.click(menuButton());
      await user.click(
        within(panel()).getByRole('button', { name: 'Search tools' })
      );
      expect(isMenuOpen()).toBe(false);
      expect(document.activeElement).toBe(field());
      await user.keyboard('{Escape}');
      expect(document.activeElement).toBe(menuButton());
    });
  });

  describe('opening another tool', () => {
    it('moves the focus to its top', async () => {
      stubScreen(true);
      const { user, location } = renderLayout('/json/');
      main().scrollTop = 300;
      await user.click(screen.getByText('Hash Generator'));
      expect(location().pathname).toBe('/hash/');
      expect(document.activeElement).toBe(main());
      expect(main().scrollTop).toBe(0);
    });

    it('does so after the menu and the search are closed', async () => {
      const { user } = renderLayout();
      await user.click(menuButton());
      await user.click(screen.getByText('Hash Generator'));
      expect(document.activeElement).toBe(main());

      await user.click(header().getByRole('button', { name: 'Search tools' }));
      await user.keyboard('cron{Enter}');
      expect(document.activeElement).toBe(main());
    });

    it('leaves the focus alone if it is already in the page', async () => {
      const { user, location } = renderLayout('/json/');
      const link = screen.getByRole('button', { name: 'Related tool' });
      await user.click(link);
      expect(location().pathname).toBe('/yaml/');
      expect(document.activeElement).toBe(link);
    });

    it('is not a change of the language', async () => {
      stubScreen(true);
      const { user, location } = renderLayout('/json/');
      main().scrollTop = 300;
      await user.click(
        screen.getByRole('button', { name: 'Select Language English' })
      );
      await user.click(screen.getByRole('option', { name: '한국어' }));
      expect(location().pathname).toBe('/ko-KR/json/');
      expect(main().scrollTop).toBe(300);
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: '언어 선택 한국어' })
      );
    });
  });

  describe('mobile menu focus', () => {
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
      expect(
        screen.getByRole('complementary', { name: "Yowu's DevTools" })
      ).toBe(panel());

      resizeTo(false);
      expect(panel().hasAttribute('inert')).toBe(true);
      await user.click(menuButton());
      expect(screen.getByRole('dialog')).toBe(panel());

      resizeTo(true);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(panel().hasAttribute('inert')).toBe(false);
    });
  });

  it('collapses to icons, remembers it and keeps the focus on the button', async () => {
    stubScreen(true);
    const { user } = renderLayout();
    expect(screen.getByText('Hash Generator')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(screen.queryByText('Hash Generator')).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.common.sidebarCollapsed)).toBe(
      'true'
    );
    const expand = screen.getByRole('button', { name: 'Expand sidebar' });
    expect(document.activeElement).toBe(expand);
    await user.click(expand);
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Collapse sidebar' })
    );
  });

  it('shows the names in the mobile menu even if the sidebar is collapsed', () => {
    const { result } = renderHook(() => useSidebarCollapse());
    act(() => result.current.setCollapsed(true));
    renderLayout();
    expect(screen.getByText('Hash Generator')).toBeTruthy();
  });
});
