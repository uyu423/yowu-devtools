import { act, renderHook, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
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
