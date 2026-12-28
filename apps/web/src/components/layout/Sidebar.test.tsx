import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { tools } from '@/tools';
import { Sidebar } from './Sidebar';

function renderSidebar({ isCollapsed = false, entry = '/' } = {}) {
  const onCloseMobile = vi.fn();
  const onToggleCollapse = vi.fn();
  const view = renderApp(
    <Sidebar
      isCollapsed={isCollapsed}
      onCloseMobile={onCloseMobile}
      onToggleCollapse={onToggleCollapse}
    />,
    entry
  );
  return { onCloseMobile, onToggleCollapse, ...view };
}

const seed = (key: string, value: unknown) =>
  localStorage.setItem(key, JSON.stringify(value));
const seedFavorites = (...ids: string[]) =>
  seed(STORAGE_KEYS.common.favorites, ids);
const seedRecent = (...ids: string[]) =>
  seed(
    STORAGE_KEYS.common.recentTools,
    ids.map((toolId) => ({ toolId, timestamp: 1 }))
  );

/** Links listed under a section heading */
function linksIn(heading: string) {
  let section = screen.getByText(heading);
  while (!section.querySelector('a')) section = section.parentElement!;
  return within(section).getAllByRole<HTMLAnchorElement>('link');
}
const hrefs = (links: HTMLElement[]) =>
  links.map((link) => link.getAttribute('href'));
const linkIn = (heading: string, href: string) =>
  linksIn(heading).find((link) => link.getAttribute('href') === href)!;

/** The favorite button in the row of a link */
const starIn = (heading: string, href: string, name: string) =>
  within(linkIn(heading, href).parentElement!).getByRole('button', { name });

/** Finds an icon button the way a mouse user does: by its tooltip */
function buttonWithTooltip(label: string) {
  const buttons = screen.getAllByRole('button');
  // The pointer may still rest on the button clicked last
  buttons.forEach((button) => fireEvent.mouseOut(button));
  const match = buttons.find((button) => {
    fireEvent.mouseOver(button);
    const found = screen.queryByText(label) !== null;
    fireEvent.mouseOut(button);
    return found;
  });
  if (!match) throw new Error(`No button shows the tooltip "${label}"`);
  return match;
}

describe('tool list', () => {
  it('links to every tool, newest first', () => {
    renderSidebar();
    expect(hrefs(linksIn('All Tools'))).toEqual(
      tools.map((tool) => `${tool.path}/`).reverse()
    );
    expect(screen.queryByText('Favorites')).toBeNull();
    expect(screen.queryByText('Recent')).toBeNull();
  });

  it('opens a tool in the current language and closes the mobile menu', async () => {
    const { user, location, onCloseMobile } = renderSidebar({
      entry: '/ko-KR/',
    });
    await user.click(screen.getByText('Text Diff'));
    expect(location().pathname).toBe('/ko-KR/diff/');
    expect(onCloseMobile).toHaveBeenCalledOnce();
  });

  it('marks the open tool as the current page', () => {
    seedFavorites('json');
    seedRecent('json', 'url');
    renderSidebar({ entry: '/json/' });
    for (const heading of ['Favorites', 'Recent', 'All Tools']) {
      const current = linksIn(heading).filter(
        (link) => link.getAttribute('aria-current') === 'page'
      );
      expect(hrefs(current)).toEqual(['/json/']);
    }
  });

  it('returns to the home page from the app name', async () => {
    const { user, location } = renderSidebar({ entry: '/ja-JP/json/' });
    await user.click(screen.getByRole('link', { name: "Yowu's DevTools" }));
    expect(location().pathname).toBe('/ja-JP/');
  });
});

describe('sorting', () => {
  it('cycles through the sort orders and remembers the choice', async () => {
    const { user } = renderSidebar();
    const saved = () => localStorage.getItem(STORAGE_KEYS.common.toolSort);
    const alphabetical = [...tools]
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((tool) => `${tool.path}/`);

    await user.click(buttonWithTooltip('Newest first'));
    expect(hrefs(linksIn('All Tools'))).toEqual(alphabetical);
    expect(saved()).toBe('alphabetical');

    await user.click(buttonWithTooltip('Alphabetical'));
    expect(hrefs(linksIn('All Tools'))).toEqual(
      tools.map((tool) => `${tool.path}/`)
    );
    expect(saved()).toBe('added');

    await user.click(buttonWithTooltip('Added order'));
    expect(saved()).toBe('newest');
  });

  it('restores the saved order', () => {
    localStorage.setItem(STORAGE_KEYS.common.toolSort, 'added');
    renderSidebar();
    expect(hrefs(linksIn('All Tools'))[0]).toBe('/json/');
  });
});

it.each([
  ['sort order', STORAGE_KEYS.common.toolSort, 'by-color'],
  ['sort order from an object key', STORAGE_KEYS.common.toolSort, 'toString'],
  ['favorites', STORAGE_KEYS.common.favorites, 'null'],
  ['favorites', STORAGE_KEYS.common.favorites, '{"json":true}'],
  ['recent tools', STORAGE_KEYS.common.recentTools, '[null]'],
])('still lists the tools when the saved %s is unusable', (_name, key, value) => {
  localStorage.setItem(key, value);
  renderSidebar();
  expect(hrefs(linksIn('All Tools'))).toEqual(
    tools.map((tool) => `${tool.path}/`).reverse()
  );
});

describe('favorites and recent tools', () => {
  it('lists favorites in the order they were added', () => {
    seedFavorites('yaml', 'json');
    renderSidebar();
    expect(hrefs(linksIn('Favorites'))).toEqual(['/yaml/', '/json/']);
  });

  it('lists recent tools, latest first', () => {
    seedRecent('hash', 'cron', 'json');
    renderSidebar();
    expect(hrefs(linksIn('Recent'))).toEqual(['/hash/', '/cron/', '/json/']);
  });

  it('skips stored tools that no longer exist', () => {
    seedFavorites('retired', 'json');
    seedRecent('retired');
    renderSidebar();
    expect(hrefs(linksIn('Favorites'))).toEqual(['/json/']);
    expect(screen.queryByText('Recent')).toBeNull();
  });

  it('adds a favorite from the full list without opening the tool', async () => {
    const { user, location, onCloseMobile } = renderSidebar();
    await user.click(starIn('All Tools', '/hash/', 'Add to favorites'));
    expect(hrefs(linksIn('Favorites'))).toEqual(['/hash/']);
    expect(localStorage.getItem(STORAGE_KEYS.common.favorites)).toBe(
      '["hash"]'
    );
    expect(location().pathname).toBe('/');
    expect(onCloseMobile).not.toHaveBeenCalled();
  });

  it.each(['Favorites', 'Recent', 'All Tools'])(
    'removes a favorite from the "%s" section',
    async (heading) => {
      seedFavorites('hash');
      seedRecent('hash');
      const { user, location } = renderSidebar();
      await user.click(starIn(heading, '/hash/', 'Remove from favorites'));
      expect(screen.queryByText('Favorites')).toBeNull();
      expect(localStorage.getItem(STORAGE_KEYS.common.favorites)).toBe('[]');
      expect(location().pathname).toBe('/');
    }
  );

  it('has no control nested inside another one', () => {
    seedFavorites('hash');
    seedRecent('hash', 'cron');
    const { container } = renderSidebar();
    expect(container.querySelectorAll('nav a')).toHaveLength(3 + tools.length);
    expect(
      screen.getAllByRole('button', { name: /favorites$/ })
    ).toHaveLength(3 + tools.length);
    expect(
      container.querySelectorAll('a button, a [tabindex], button a')
    ).toHaveLength(0);
  });

  it('reaches the star right after its link with Tab', async () => {
    const { user, location } = renderSidebar();
    act(() => linkIn('All Tools', '/hash/').focus());
    await user.tab();
    expect(document.activeElement).toBe(
      starIn('All Tools', '/hash/', 'Add to favorites')
    );
    await user.keyboard('{Enter}');
    expect(hrefs(linksIn('Favorites'))).toEqual(['/hash/']);
    expect(location().pathname).toBe('/');
  });

  it('shows the beta mark in every section', () => {
    seedFavorites('video-studio');
    seedRecent('video-studio');
    renderSidebar();
    for (const heading of ['Favorites', 'Recent', 'All Tools']) {
      expect(
        within(linkIn(heading, '/video-studio/')).getByText('Beta')
      ).toBeTruthy();
    }
  });
});

describe('collapsed mode', () => {
  it('names every link and button', () => {
    seedFavorites('hash');
    renderSidebar({ isCollapsed: true });
    expect(screen.getAllByRole('link', { name: 'Hash Generator' })).toHaveLength(
      2
    );
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeTruthy();
    for (const control of screen.queryAllByRole('link', { name: '' })) {
      throw new Error(`Link without a name: ${control.outerHTML}`);
    }
  });

  it('keeps the focus on a link while the sidebar updates', () => {
    const { container } = renderSidebar({ isCollapsed: true });
    const link = container.querySelector<HTMLAnchorElement>('a[href="/hash/"]')!;
    act(() => link.focus());
    act(() => {
      window.dispatchEvent(
        new CustomEvent('favorites-changed', { detail: ['json'] })
      );
    });
    expect(container.querySelectorAll('a[href="/json/"]')).toHaveLength(2);
    expect(document.activeElement).toBe(link);
  });

  it('shows a tooltip with the tool name instead of text', async () => {
    const { user, container } = renderSidebar({ isCollapsed: true });
    expect(screen.queryByText('Hash Generator')).toBeNull();
    const link = container.querySelector('a[href="/hash/"]')!;
    await user.hover(link);
    expect(screen.getByText('Hash Generator')).toBeTruthy();
    await user.unhover(link);
    expect(screen.queryByText('Hash Generator')).toBeNull();
  });

  it('keeps favorites, recent tools and navigation', async () => {
    seedFavorites('hash');
    seedRecent('hash', 'cron');
    const { user, location, container, onCloseMobile } = renderSidebar({
      isCollapsed: true,
      entry: '/hash/',
    });
    const links = [
      ...container.querySelectorAll<HTMLAnchorElement>('nav a'),
    ];
    expect(hrefs(links).slice(0, 3)).toEqual(['/hash/', '/hash/', '/cron/']);
    expect(links).toHaveLength(3 + tools.length);
    expect(links[0].getAttribute('aria-current')).toBe('page');

    await user.click(links[2]);
    expect(location().pathname).toBe('/cron/');
    expect(onCloseMobile).toHaveBeenCalledOnce();
  });

  it('can be expanded and collapsed', async () => {
    const collapsed = renderSidebar({ isCollapsed: true });
    await collapsed.user.click(buttonWithTooltip('Expand sidebar'));
    expect(collapsed.onToggleCollapse).toHaveBeenCalledOnce();
    collapsed.unmount();

    const expanded = renderSidebar();
    await expanded.user.click(buttonWithTooltip('Collapse sidebar'));
    expect(expanded.onToggleCollapse).toHaveBeenCalledOnce();
  });
});

it('names the icon buttons of the expanded sidebar', async () => {
  const { user, onToggleCollapse, onCloseMobile } = renderSidebar();
  expect(screen.queryAllByRole('button', { name: '' })).toEqual([]);
  expect(screen.getByRole('button', { name: 'Settings' })).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
  expect(onToggleCollapse).toHaveBeenCalledOnce();
  await user.click(screen.getByRole('button', { name: 'Close menu' }));
  expect(onCloseMobile).toHaveBeenCalledOnce();
  await user.click(screen.getByRole('button', { name: 'Newest first' }));
  expect(screen.getByRole('button', { name: 'Alphabetical' })).toBeTruthy();
});

it('shows the current theme to assistive technology', async () => {
  const { user } = renderSidebar();
  await user.click(screen.getByRole('button', { name: 'Dark Mode' }));
  expect(
    screen.getByRole('button', { name: 'Dark Mode', pressed: true })
  ).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Light Mode', pressed: false })
  ).toBeTruthy();
});

describe('settings menu', () => {
  const settings = () => buttonWithTooltip('Settings');
  const storageItem = () =>
    screen.queryByRole('button', { name: 'Local storage manager' });
  const installItem = () => screen.queryByRole('button', { name: 'Install App' });

  // The install controller is shared by the whole page
  afterEach(() => {
    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
  });

  it('opens and closes, also with Escape and a click outside', async () => {
    const { user } = renderSidebar();
    const button = settings();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    await user.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(storageItem()).not.toBeNull();
    await user.click(button);
    expect(storageItem()).toBeNull();

    await user.click(button);
    await user.keyboard('a');
    expect(storageItem()).not.toBeNull();
    await user.keyboard('{Escape}');
    expect(storageItem()).toBeNull();

    await user.click(button);
    await user.click(screen.getByText('All Tools'));
    expect(storageItem()).toBeNull();
  });

  it('opens the storage manager and closes it again', async () => {
    const { user } = renderSidebar();
    await user.click(settings());
    await user.click(storageItem()!);
    expect(
      screen.getByRole('heading', { name: 'Local storage manager' })
    ).toBeTruthy();
    expect(storageItem()).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(
      screen.queryByRole('heading', { name: 'Local storage manager' })
    ).toBeNull();
  });

  it('returns the focus to the settings button', async () => {
    const { user } = renderSidebar();
    const button = settings();
    await user.click(button);
    await user.tab();
    expect(document.activeElement).toBe(storageItem());
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(button);

    await user.click(button);
    await user.click(storageItem()!);
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(
      true
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('offers installation only when the browser supports it', async () => {
    const { user } = renderSidebar();
    await user.click(settings());
    expect(installItem()).toBeNull();

    const prompt = vi.fn(async () => {});
    act(() => {
      window.dispatchEvent(
        Object.assign(new Event('beforeinstallprompt'), {
          prompt,
          userChoice: Promise.resolve({ outcome: 'accepted' }),
        })
      );
    });
    await user.click(installItem()!);
    expect(prompt).toHaveBeenCalledOnce();

    await user.click(settings());
    expect(storageItem()).not.toBeNull();
    expect(installItem()).toBeNull();
  });
});

describe('theme', () => {
  it('switches and remembers the theme', async () => {
    const { user } = renderSidebar();
    const saved = () => localStorage.getItem(STORAGE_KEYS.common.theme);
    const root = document.documentElement;

    await user.click(screen.getByRole('button', { name: 'Dark Mode' }));
    expect(saved()).toBe('dark');
    expect(root.classList).toContain('dark');

    await user.click(screen.getByRole('button', { name: 'Light Mode' }));
    expect(saved()).toBe('light');
    expect(root.classList).not.toContain('dark');

    await user.click(screen.getByRole('button', { name: 'System Mode' }));
    await waitFor(() => expect(saved()).toBe('system'));
  });
});
