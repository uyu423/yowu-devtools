import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { endInstallOffer, offerInstall } from '@/test/offerInstall';
import { renderApp } from '@/test/renderApp';
import { stubScreen } from '@/test/stubScreen';
import { tools } from '@/tools';
import { Sidebar } from './Sidebar';

function renderSidebar({ isCollapsed = false, entry = '/' } = {}) {
  const onCloseMobile = vi.fn();
  const onToggleCollapse = vi.fn();
  const onOpenSearch = vi.fn();
  const view = renderApp(
    <Sidebar
      isCollapsed={isCollapsed}
      onCloseMobile={onCloseMobile}
      onToggleCollapse={onToggleCollapse}
      onOpenSearch={onOpenSearch}
    />,
    entry
  );
  return { onCloseMobile, onToggleCollapse, onOpenSearch, ...view };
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

const GROUPS = {
  'Convert and format': [
    '/json/',
    '/url/',
    '/base64/',
    '/time/',
    '/yaml/',
    '/sql/',
    '/properties-yaml/',
  ],
  'Text and expressions': ['/diff/', '/cron/', '/regex/', '/string-length/'],
  'Security and generators': [
    '/hash/',
    '/uuid/',
    '/password/',
    '/jwt-decoder/',
    '/jwt-encoder/',
  ],
  'API and HTTP': [
    '/url-parser/',
    '/curl/',
    '/api-tester/',
    '/api-diff/',
    '/api-burst-test/',
  ],
  'Images and video': ['/image-studio/', '/video-studio/'],
};
const SECURITY = 'Security and generators';

const nav = () => within(screen.getByRole('navigation', { name: 'All Tools' }));
const section = (name: string) => nav().queryByRole('list', { name });
/** Links of a section */
const linksIn = (name: string) =>
  within(section(name)!).getAllByRole<HTMLAnchorElement>('link');
const hrefs = (links: HTMLElement[]) =>
  links.map((link) => link.getAttribute('href'));
const linkIn = (name: string, href: string) =>
  linksIn(name).find((link) => link.getAttribute('href') === href)!;
const sectionNames = () =>
  nav()
    .getAllByRole('list')
    .map(
      (list) =>
        list.getAttribute('aria-label') ??
        document.getElementById(list.getAttribute('aria-labelledby')!)!
          .textContent
    );
const button = (name: string) => screen.getByRole('button', { name });

describe('tool list', () => {
  it('has every tool once, in its group', () => {
    renderSidebar();
    expect(sectionNames()).toEqual(Object.keys(GROUPS));
    for (const [name, links] of Object.entries(GROUPS)) {
      expect(hrefs(linksIn(name)).sort()).toEqual([...links].sort());
    }
    expect(nav().getAllByRole('link')).toHaveLength(tools.length);
  });

  it('names the groups in the language of the page', () => {
    renderSidebar({ entry: '/ko-KR/' });
    expect(
      screen.getAllByRole('list').map((list) => list.previousSibling?.textContent)
    ).toEqual([
      '변환과 포맷',
      '텍스트와 표현식',
      '보안과 생성',
      'API와 HTTP',
      '이미지와 비디오',
    ]);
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
    renderSidebar({ entry: '/json/' });
    for (const name of ['Favorites', 'Convert and format']) {
      const current = linksIn(name).filter(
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

  /** A list from 0 to 300 px, in which the links stand at these positions */
  function stubPositions(tops: Record<string, number>) {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        const top = tops[this.getAttribute('href') ?? ''];
        return top === undefined
          ? new DOMRect(0, 0, 200, 300)
          : new DOMRect(0, top, 200, 36);
      }
    );
    return () =>
      screen.getByRole('navigation', { name: 'All Tools' }).parentElement!
        .scrollTop;
  }

  it('scrolls to the open tool only if it is out of sight', () => {
    const scrollTop = stubPositions({ '/hash/': 700, '/json/': 40 });
    const first = renderSidebar({ entry: '/json/' });
    expect(scrollTop()).toBe(0);
    first.unmount();
    renderSidebar({ entry: '/hash/' });
    // In the middle of the list
    expect(scrollTop()).toBe(550);
  });
});

describe('order of the tools', () => {
  const chooseOrder = async (
    user: ReturnType<typeof renderSidebar>['user'],
    from: string,
    to: string
  ) => {
    await user.click(button('Settings'));
    await user.click(button(`Order of tools in the sidebar ${from}`));
    await user.click(screen.getByRole('option', { name: to }));
    await user.keyboard('{Escape}');
  };
  const saved = () => localStorage.getItem(STORAGE_KEYS.common.toolSort);

  it('changes inside the groups and is remembered', async () => {
    const { user } = renderSidebar();
    expect(hrefs(linksIn('API and HTTP'))[0]).toBe('/api-tester/');

    await chooseOrder(user, 'Default order', 'Alphabetical');
    expect(hrefs(linksIn('Convert and format'))).toEqual([
      '/base64/',
      '/json/',
      '/properties-yaml/',
      '/sql/',
      '/time/',
      '/url/',
      '/yaml/',
    ]);
    expect(saved()).toBe('alphabetical');

    await chooseOrder(user, 'Alphabetical', 'Newest first');
    expect(hrefs(linksIn('Images and video'))).toEqual([
      '/video-studio/',
      '/image-studio/',
    ]);
    expect(saved()).toBe('newest');
    expect(sectionNames()).toEqual(Object.keys(GROUPS));
  });

  it('keeps the order saved by earlier versions', () => {
    localStorage.setItem(STORAGE_KEYS.common.toolSort, 'newest');
    renderSidebar();
    expect(hrefs(linksIn('Images and video'))[0]).toBe('/video-studio/');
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
  expect(sectionNames()).toEqual(Object.keys(GROUPS));
  expect(nav().getAllByRole('link')).toHaveLength(tools.length);
  expect(hrefs(linksIn('Images and video'))).toEqual([
    '/image-studio/',
    '/video-studio/',
  ]);
});

describe('favorites and recent tools', () => {
  it('lists favorites in the order they were added', () => {
    seedFavorites('yaml', 'json');
    renderSidebar();
    expect(sectionNames()[0]).toBe('Favorites');
    expect(hrefs(linksIn('Favorites'))).toEqual(['/yaml/', '/json/']);
  });

  it('lists recent tools, latest first', () => {
    seedRecent('hash', 'cron', 'json');
    renderSidebar();
    expect(hrefs(linksIn('Recent'))).toEqual(['/hash/', '/cron/', '/json/']);
  });

  it('does not repeat favorites and the open tool as recent tools', () => {
    seedFavorites('hash');
    seedRecent('json', 'hash', 'cron');
    renderSidebar({ entry: '/json/' });
    expect(sectionNames().slice(0, 2)).toEqual(['Favorites', 'Recent']);
    expect(hrefs(linksIn('Recent'))).toEqual(['/cron/']);
  });

  it('skips stored tools that no longer exist', () => {
    seedFavorites('retired', 'json');
    seedRecent('retired');
    renderSidebar();
    expect(hrefs(linksIn('Favorites'))).toEqual(['/json/']);
    expect(section('Recent')).toBeNull();
  });

  it('adds a favorite from its group without opening the tool', async () => {
    const { user, location, onCloseMobile } = renderSidebar();
    await user.click(button('Add Hash Generator to favorites'));
    expect(hrefs(linksIn('Favorites'))).toEqual(['/hash/']);
    expect(localStorage.getItem(STORAGE_KEYS.common.favorites)).toBe(
      '["hash"]'
    );
    expect(location().pathname).toBe('/');
    expect(onCloseMobile).not.toHaveBeenCalled();
  });

  it.each(['Favorites', SECURITY])(
    'removes a favorite from the "%s" section',
    async (name) => {
      seedFavorites('hash');
      const { user, location } = renderSidebar();
      await user.click(
        within(section(name)!).getByRole('button', {
          name: 'Remove Hash Generator from favorites',
        })
      );
      expect(section('Favorites')).toBeNull();
      expect(localStorage.getItem(STORAGE_KEYS.common.favorites)).toBe('[]');
      expect(location().pathname).toBe('/');
    }
  );

  it('has no control nested inside another one', () => {
    seedFavorites('hash');
    seedRecent('hash', 'cron');
    const { container } = renderSidebar();
    expect(nav().getAllByRole('link')).toHaveLength(2 + tools.length);
    expect(nav().getAllByRole('button', { name: /favorites$/ })).toHaveLength(
      2 + tools.length
    );
    expect(
      container.querySelectorAll('a button, a [tabindex], button a')
    ).toHaveLength(0);
  });

  it('reaches the star right after its link with Tab', async () => {
    const { user, location } = renderSidebar();
    act(() => linkIn(SECURITY, '/hash/').focus());
    await user.tab();
    expect(document.activeElement).toBe(
      button('Add Hash Generator to favorites')
    );
    await user.keyboard('{Enter}');
    expect(hrefs(linksIn('Favorites'))).toEqual(['/hash/']);
    expect(location().pathname).toBe('/');
  });

  it('shows the beta mark in every section', () => {
    seedFavorites('video-studio');
    renderSidebar();
    for (const name of ['Favorites', 'Images and video']) {
      expect(
        within(linkIn(name, '/video-studio/')).getByText('Beta')
      ).toBeTruthy();
    }
  });
});

describe('search button', () => {
  it.each([false, true])(
    'opens the search, collapsed: %s',
    async (isCollapsed) => {
      const { user, onOpenSearch } = renderSidebar({ isCollapsed });
      const search = button('Search tools');
      await user.click(search);
      expect(onOpenSearch).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(search);
    }
  );

  it('shows its shortcut', () => {
    renderSidebar();
    expect(within(button('Search tools')).getByText('Ctrl+K')).toBeTruthy();
    expect(button('Search tools').getAttribute('aria-keyshortcuts')).toBe(
      'Control+K Meta+K'
    );
  });
});

describe('collapsed mode', () => {
  it('names every link and button', () => {
    seedFavorites('hash');
    renderSidebar({ isCollapsed: true });
    expect(screen.getAllByRole('link', { name: 'Hash Generator' })).toHaveLength(
      2
    );
    expect(button('Expand sidebar')).toBeTruthy();
    expect(screen.queryAllByRole('link', { name: '' })).toEqual([]);
    expect(screen.queryAllByRole('button', { name: '' })).toEqual([]);
    expect(sectionNames()).toEqual(['Favorites', ...Object.keys(GROUPS)]);
  });

  it('keeps the focus on a link while the sidebar updates', () => {
    const { container } = renderSidebar({ isCollapsed: true });
    const link = container.querySelector<HTMLAnchorElement>('a[href="/hash/"]')!;
    act(() => link.focus());
    // In another tab
    seedFavorites('json');
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: STORAGE_KEYS.common.favorites })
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
    const { user, location, onCloseMobile } = renderSidebar({
      isCollapsed: true,
      entry: '/hash/',
    });
    const links = nav().getAllByRole('link');
    expect(hrefs(links).slice(0, 2)).toEqual(['/hash/', '/cron/']);
    expect(links).toHaveLength(2 + tools.length);
    expect(links[0].getAttribute('aria-current')).toBe('page');

    await user.click(links[1]);
    expect(location().pathname).toBe('/cron/');
    expect(onCloseMobile).toHaveBeenCalledOnce();
  });

  // jsdom has no layout, so this checks what the width depends on
  it('leaves room for a scrollbar and never scrolls sideways', () => {
    renderSidebar({ isCollapsed: true });
    const list = screen.getByRole('navigation', { name: 'All Tools' });
    const scroller = list.parentElement!;
    expect(scroller.classList).toContain('overflow-x-hidden');
    expect(scroller.classList).toContain('[scrollbar-width:thin]');
    for (const box of [scroller, list, ...nav().getAllByRole('list')]) {
      expect(box.className).not.toMatch(/(^|\s)(p|px|pl|pr|m|mx|ml|mr)-/);
    }
  });

  it('leads to the home page', async () => {
    const { user, location } = renderSidebar({
      isCollapsed: true,
      entry: '/ko-KR/json/',
    });
    await user.click(screen.getByRole('link', { name: '홈' }));
    expect(location().pathname).toBe('/ko-KR/');
  });

  it('reaches the language and the theme through the settings', async () => {
    const { user, location } = renderSidebar({
      isCollapsed: true,
      entry: '/json/',
    });
    await user.click(button('Settings'));
    const dialog = within(screen.getByRole('dialog', { name: 'Settings' }));
    await user.click(dialog.getByRole('button', { name: 'Dark Mode' }));
    expect(localStorage.getItem(STORAGE_KEYS.common.theme)).toBe('dark');
    // The name starts with the visible label
    expect(dialog.getByText('Language').tagName).toBe('LABEL');
    await user.click(dialog.getByRole('button', { name: 'Language English' }));
    await user.click(dialog.getByRole('option', { name: '한국어' }));
    await waitFor(() => expect(location().pathname).toBe('/ko-KR/json/'));
  });

  it('can be expanded and collapsed on a large screen', async () => {
    stubScreen(true);
    const collapsed = renderSidebar({ isCollapsed: true });
    await collapsed.user.click(button('Expand sidebar'));
    expect(collapsed.onToggleCollapse).toHaveBeenCalledOnce();
    collapsed.unmount();

    const expanded = renderSidebar();
    expect(screen.queryByRole('button', { name: 'Close menu' })).toBeNull();
    await expanded.user.click(button('Collapse sidebar'));
    expect(expanded.onToggleCollapse).toHaveBeenCalledOnce();
  });
});

it('names all buttons and can be closed as a menu', async () => {
  const { user, onCloseMobile } = renderSidebar();
  expect(screen.queryAllByRole('button', { name: '' })).toEqual([]);
  expect(screen.queryByRole('button', { name: 'Collapse sidebar' })).toBeNull();
  await user.click(button('Close menu'));
  expect(onCloseMobile).toHaveBeenCalledOnce();
});

describe('settings', () => {
  const storageItem = () =>
    screen.queryByRole('button', { name: 'Local storage manager' });
  const installItem = () => screen.queryByRole('button', { name: 'Install App' });

  afterEach(endInstallOffer);

  it('returns the focus after Escape', async () => {
    const { user } = renderSidebar();
    await user.click(button('Settings'));
    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button('Settings'));
  });

  it('opens the storage manager in its place and returns the focus', async () => {
    const { user } = renderSidebar();
    await user.click(button('Settings'));
    await user.click(storageItem()!);
    const dialog = screen.getByRole('dialog', { name: 'Local storage manager' });
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button('Settings'));
  });

  it('offers installation only when the browser supports it', async () => {
    const { user } = renderSidebar();
    await user.click(button('Settings'));
    expect(installItem()).toBeNull();

    const prompt = offerInstall();
    await user.click(installItem()!);
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(button('Settings'));
    expect(storageItem()).not.toBeNull();
    expect(installItem()).toBeNull();
  });
});

describe('install prompt', () => {
  const prompt = () => screen.queryByRole('region', { name: 'Install App' });
  afterEach(endInstallOffer);

  it('is in the open sidebar of a large screen', () => {
    seedRecent('json', 'url');
    stubScreen(true);
    const { unmount } = renderSidebar();
    offerInstall();
    expect(prompt()).not.toBeNull();
    unmount();
    renderSidebar({ isCollapsed: true });
    expect(prompt()).toBeNull();
  });

  it('is not in the menu of a small screen', () => {
    seedRecent('json', 'url');
    renderSidebar();
    offerInstall();
    expect(prompt()).toBeNull();
  });
});

describe('theme', () => {
  it('switches, tells and remembers the theme', async () => {
    const { user } = renderSidebar();
    const saved = () => localStorage.getItem(STORAGE_KEYS.common.theme);
    const root = document.documentElement;
    const themes = within(screen.getByRole('group', { name: 'Theme' }));
    const pressed = () =>
      themes.getByRole('button', { pressed: true }).getAttribute('aria-label');

    await user.click(button('Dark Mode'));
    expect(saved()).toBe('dark');
    expect(root.classList).toContain('dark');
    expect(pressed()).toBe('Dark Mode');

    await user.click(button('Light Mode'));
    expect(saved()).toBe('light');
    expect(root.classList).not.toContain('dark');
    expect(pressed()).toBe('Light Mode');

    await user.click(button('System Mode'));
    await waitFor(() => expect(saved()).toBe('system'));
    expect(pressed()).toBe('System Mode');
  });
});
