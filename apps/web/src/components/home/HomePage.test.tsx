import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSidebarCollapse } from '@/hooks/useSidebarCollapse';
import { I18N } from '@/i18n';
import { SUPPORTED_LOCALES } from '@/lib/constants';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { endInstallOffer, offerInstall } from '@/test/offerInstall';
import { renderApp } from '@/test/renderApp';
import { stubScreen } from '@/test/stubScreen';
import { getToolI18nKey, tools } from '@/tools';
import { HomePage } from './HomePage';

const renderHome = (entry = '/') => renderApp(<HomePage />, entry);

const field = () => screen.getByRole<HTMLInputElement>('searchbox');
const headings = () =>
  screen
    .getAllByRole('heading', { level: 2 })
    .map((heading) => heading.textContent);
const hrefs = (container: HTMLElement) =>
  within(container)
    .getAllByRole('link')
    .map((link) => link.getAttribute('href'));
const results = () => screen.getByRole('list', { name: 'Search tools' });
const seedRecent = (...ids: string[]) =>
  localStorage.setItem(
    STORAGE_KEYS.common.recentTools,
    JSON.stringify(ids.map((toolId) => ({ toolId, timestamp: 1 })))
  );
const seedFavorites = (...ids: string[]) =>
  localStorage.setItem(STORAGE_KEYS.common.favorites, JSON.stringify(ids));

const GROUPS = [
  'Convert and format',
  'Text and expressions',
  'Security and generators',
  'API and HTTP',
  'Images and video',
];

describe('tools', () => {
  it('come in groups before the text about the project', () => {
    const { container } = renderHome();
    expect(headings()).toEqual([...GROUPS, 'Why it exists']);
    expect(container.querySelectorAll('section li a')).toHaveLength(
      tools.length
    );
  });

  it('have a link with only their name, and one line about them', () => {
    renderHome();
    const link = screen.getByRole('link', { name: 'Hash Generator' });
    expect(link.closest('li')!.textContent).toBe(
      'Hash GeneratorHash text and files, HMAC'
    );
  });

  it.each(SUPPORTED_LOCALES.map(({ code }) => code))(
    'have a short line of their own in %s',
    (locale) => {
      const summaries = I18N[locale].toolSummary as Record<string, string>;
      const lines = tools.map((tool) => summaries[getToolI18nKey(tool)]);
      // Wide characters take the space of two
      const widths = lines.map((line) =>
        [...line].reduce((sum, char) => sum + (char > '\u2e80' ? 2 : 1), 0)
      );
      expect(new Set(lines).size).toBe(tools.length);
      expect(Math.min(...widths)).toBeGreaterThan(5);
      expect(Math.max(...widths)).toBeLessThanOrEqual(40);
    }
  );
});

describe('favorites and recent tools', () => {
  it('come first, each tool once', () => {
    seedFavorites('hash', 'yaml');
    seedRecent('yaml', 'cron');
    renderHome('/ko-KR/');
    expect(headings().slice(0, 3)).toEqual([
      '즐겨찾기',
      '최근 사용',
      '변환과 포맷',
    ]);
    const section = (name: string) =>
      screen.getByRole('heading', { name }).closest('section')!;
    expect(hrefs(section('즐겨찾기'))).toEqual(['/ko-KR/hash/', '/ko-KR/yaml/']);
    expect(hrefs(section('최근 사용'))).toEqual(['/ko-KR/cron/']);
  });
});

describe('search', () => {
  it('shows only matching tools while typing, the best one first', async () => {
    seedFavorites('hash');
    const { user } = renderHome();
    await user.type(field(), 'jwt');
    expect(hrefs(results()).slice(0, 2).sort()).toEqual([
      '/jwt-decoder/',
      '/jwt-encoder/',
    ]);
    expect(headings()).toEqual(['Why it exists']);
    const count = hrefs(results()).length;
    expect(screen.getByRole('status').textContent).toBe(
      `Tools found: ${count}. Enter opens the first one.`
    );

    await user.clear(field());
    expect(headings()).toEqual(['Favorites', ...GROUPS, 'Why it exists']);
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it.each([
    ['/ko-KR/', '비밀번호', '/ko-KR/password/'],
    ['/ja-JP/', 'パスワード', '/ja-JP/password/'],
    ['/zh-CN/', '密码', '/zh-CN/password/'],
    ['/es-ES/', 'contrasena', '/es-ES/password/'],
    ['/', 'unix timestamp converter', '/time/'],
  ])('on %s "%s" and Enter open %s', async (entry, query, target) => {
    const { user, location } = renderHome(entry);
    await user.type(field(), `${query}{Enter}`);
    expect(location().pathname).toBe(target);
  });

  it('moves between the field and the results with the arrow keys', async () => {
    const { user, location } = renderHome();
    await user.type(field(), 'jwt');
    const links = within(results()).getAllByRole('link');
    await user.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(field());
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(links[0]);
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(links[1]);
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(document.activeElement).toBe(field());
    await user.keyboard(`{ArrowDown>${links.length + 3}/}`);
    expect(document.activeElement).toBe(links.at(-1));
    const target = links.at(-1)!.getAttribute('href');
    await user.keyboard('{Enter}');
    expect(location().pathname).toBe(target);
  });

  it('ends with Escape, also from a result', async () => {
    const { user } = renderHome();
    await user.type(field(), 'jwt{ArrowDown}{Escape}');
    expect(field().value).toBe('');
    expect(document.activeElement).toBe(field());
    expect(headings()).toEqual([...GROUPS, 'Why it exists']);
  });

  it('says that nothing was found and offers all tools', async () => {
    const { user, location } = renderHome();
    await user.type(field(), 'zzzzqqq{ArrowDown}{Enter}');
    expect(location().pathname).toBe('/');
    expect(screen.getByRole('status').textContent).toBe(
      'No tool found for "zzzzqqq". Try another word, for example json or compare.'
    );
    await user.click(screen.getByRole('button', { name: 'Show all tools' }));
    expect(field().value).toBe('');
    expect(document.activeElement).toBe(field());
    expect(headings()).toEqual([...GROUPS, 'Why it exists']);
  });

  it('shows all tools on a touch device without opening the keyboard', async () => {
    const { user } = renderHome();
    await user.type(field(), 'zzzzqqq');
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: query === '(pointer: coarse)',
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList
    );
    await user.click(screen.getByRole('button', { name: 'Show all tools' }));
    expect(field().value).toBe('');
    expect(document.activeElement).not.toBe(field());
    vi.mocked(window.matchMedia).mockRestore();
  });

  it('leaves the keys to an input method that is composing', async () => {
    const { user } = renderHome();
    await user.type(field(), 'jwt');
    for (const key of ['ArrowDown', 'Escape']) {
      expect(fireEvent.keyDown(field(), { key, keyCode: 229 })).toBe(true);
      expect(fireEvent.keyDown(field(), { key, isComposing: true })).toBe(true);
    }
    expect(field().value).toBe('jwt');
    expect(document.activeElement).toBe(field());
  });

  it('leaves arrow keys alone without a search', () => {
    renderHome();
    expect(fireEvent.keyDown(field(), { key: 'ArrowDown' })).toBe(true);
    expect(fireEvent.keyDown(field(), { key: 'Escape' })).toBe(true);
  });
});

describe('install prompt', () => {
  const prompt = () => screen.queryByRole('region', { name: 'Install App' });

  /** The collapse state is shared by the whole page */
  function CollapseButton() {
    const { toggleCollapse } = useSidebarCollapse();
    return <button onClick={toggleCollapse}>Toggle</button>;
  }
  afterEach(endInstallOffer);

  it('stands between the tools and the text on small screens', () => {
    seedRecent('json', 'url');
    renderHome();
    offerInstall();
    const about = screen.getByRole('heading', { name: 'Why it exists' });
    const media = screen.getByRole('heading', { name: 'Images and video' });
    const { DOCUMENT_POSITION_FOLLOWING: FOLLOWS } = Node;
    expect(media.compareDocumentPosition(prompt()!) & FOLLOWS).toBeTruthy();
    expect(prompt()!.compareDocumentPosition(about) & FOLLOWS).toBeTruthy();
  });

  it('is on large screens only while the sidebar is collapsed', () => {
    seedRecent('json', 'url');
    stubScreen(true);
    renderApp(
      <>
        <CollapseButton />
        <HomePage />
      </>
    );
    offerInstall();
    expect(prompt()).toBeNull();
    const toggle = () =>
      act(() => screen.getByRole('button', { name: 'Toggle' }).click());
    toggle();
    expect(prompt()).not.toBeNull();
    toggle();
    expect(prompt()).toBeNull();
  });
});
