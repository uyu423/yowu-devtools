import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { I18N } from '@/i18n';
import { trackPageView } from '@/lib/analytics';
import { SUPPORTED_LOCALES, type LocaleCode } from '@/lib/constants';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import '@/test/loadTools';
import { endInstallOffer, offerInstall } from '@/test/offerInstall';
import { renderApp } from '@/test/renderApp';
import { getToolI18nKey, tools } from '@/tools';

vi.mock('@/lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/analytics')>()),
  trackPageView: vi.fn(),
}));

const page = () => within(screen.getByRole('main'));
const toolTitle = (id: string, locale: LocaleCode) =>
  (I18N[locale].tool as unknown as Record<string, { title: string }>)[
    getToolI18nKey(id)
  ].title;
const recentIds = () =>
  (
    JSON.parse(
      localStorage.getItem(STORAGE_KEYS.common.recentTools) ?? '[]'
    ) as { toolId: string }[]
  ).map((tool) => tool.toolId);

const expectTool = (id: string, locale: LocaleCode) => {
  expect(page().getByRole('heading', { level: 1 }).textContent).toBe(
    toolTitle(id, locale)
  );
};
const expectHome = (locale: LocaleCode) =>
  expect(
    page().getByRole('heading', {
      level: 2,
      name: I18N[locale].toolCategory.convert,
    })
  ).toBeTruthy();

beforeEach(() => {
  // Tools log the state of the browser extension
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  // jsdom has no canvas; Image Studio asks it for the supported formats
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
    'data:image/png;base64,'
  );
});

describe('tool addresses', () => {
  it.each(tools)(
    'has the width of $id, so that its heading does not move when it is loaded',
    ({ path, width }) => {
      renderApp(<App />, path);
      const outer = page()
        .getByRole('heading', { level: 1 })
        .closest('.min-h-full')!;
      expect(
        [...outer.classList].filter((name) => /^(max-w|mx)-/.test(name)).join(' ')
      ).toBe(width);
    }
  );

  it.each(tools.map((tool) => [tool.id, tool.path]))(
    'opens %s with and without a language prefix and trailing slash',
    (id, path) => {
      for (const [entry, locale] of [
        [path, 'en-US'],
        [`${path}/`, 'en-US'],
        [`/ko-KR${path}`, 'ko-KR'],
        [`/ko-KR${path}/`, 'ko-KR'],
      ] as const) {
        localStorage.clear();
        const { location, unmount } = renderApp(<App />, entry);
        expect(location().pathname).toBe(entry);
        expectTool(id, locale);
        expect(recentIds()).toEqual([id]);
        unmount();
      }
    }
  );

  it.each(SUPPORTED_LOCALES.map((locale) => locale.code))(
    'serves the home page and tools in %s',
    (locale) => {
      const home = renderApp(<App />, `/${locale}/`);
      expectHome(locale);
      expect(document.documentElement.lang).toBe(locale);
      home.unmount();
      renderApp(<App />, `/${locale}/url/`);
      expectTool('url', locale);
    }
  );

  it.each([
    ['/nope', '/'],
    ['/json/extra/', '/'],
    ['/fr-FR/json/', '/'],
    ['/ko-KR/nope/', '/ko-KR/'],
  ])('sends the unknown address %s to %s', async (entry, target) => {
    const { location } = renderApp(<App />, entry);
    await waitFor(() => expect(location().pathname).toBe(target));
    expectHome(target === '/' ? 'en-US' : 'ko-KR');
    expect(recentIds()).toEqual([]);
  });
});

describe('home page', () => {
  it('links to every tool in the current language', async () => {
    const { user, location } = renderApp(<App />, '/es-ES/');
    const hrefs = page()
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual(
      expect.arrayContaining(tools.map((tool) => `/es-ES${tool.path}/`))
    );

    await user.click(page().getByText('Hash Generator'));
    expect(location().pathname).toBe('/es-ES/hash/');
    expectTool('hash', 'es-ES');
  });

  it.each(['/', '/nope'])('sets the page title at %s', (entry) => {
    document.title = 'old';
    renderApp(<App />, entry);
    expect(document.title).toBe("Free Online Developer Tools | Yowu's DevTools");
  });
});

describe('recent tools', () => {
  it('keeps the last three tools, latest first and without repeats', async () => {
    const { user } = renderApp(<App />, '/json/');
    const sidebar = within(screen.getByRole('navigation'));
    for (const title of ['Hash Generator', 'Cron Parser', 'Text Diff']) {
      await user.click(sidebar.getAllByText(title)[0]);
    }
    expect(recentIds()).toEqual(['diff', 'cron', 'hash']);

    await user.click(sidebar.getAllByText('Hash Generator')[0]);
    expect(recentIds()).toEqual(['hash', 'diff', 'cron']);
  });

  it('shows visited tools in the sidebar and offers installation at home', async () => {
    const error = vi.spyOn(console, 'error');
    const { user } = renderApp(<App />, '/');
    const sidebar = within(screen.getByRole('navigation'));
    const goHome = () =>
      user.click(
        within(screen.getByRole('banner')).getByRole('link', {
          name: "Yowu's DevTools",
        })
      );
    const installPrompt = () =>
      screen.queryByRole('region', { name: 'Install App' });
    offerInstall();
    expect(sidebar.queryByText('Recent')).toBeNull();

    // The open tool is not a recent one
    await user.click(sidebar.getByText('Hash Generator'));
    expect(sidebar.queryByText('Recent')).toBeNull();
    await goHome();
    expect(sidebar.getByText('Recent')).toBeTruthy();
    expect(sidebar.getAllByText('Hash Generator')).toHaveLength(2);
    expect(installPrompt()).toBeNull();

    await user.click(sidebar.getByText('Cron Parser'));
    expect(sidebar.getAllByText('Hash Generator')).toHaveLength(2);
    expect(sidebar.getAllByText('Cron Parser')).toHaveLength(1);
    // Never in the way of a tool
    expect(installPrompt()).toBeNull();
    await goHome();
    expect(installPrompt()).not.toBeNull();
    expect(
      error.mock.calls.filter(([message]) =>
        String(message).includes('Cannot update a component')
      )
    ).toEqual([]);
    endInstallOffer();
  });

  it('does not count the home page', () => {
    renderApp(<App />, '/ko-KR/');
    expect(recentIds()).toEqual([]);
  });
});

it('counts page views by tool and language only', async () => {
  const { user } = renderApp(<App />, '/ko-KR/');
  expect(trackPageView).toHaveBeenLastCalledWith('home', 'ko-KR');
  await user.click(page().getByText('YAML Converter'));
  expect(trackPageView).toHaveBeenLastCalledWith('yaml', 'ko-KR');
});

describe('command palette shortcut', () => {
  const palette = () =>
    screen.queryByRole('combobox', { name: 'Search tools' });

  it.each(['ctrlKey', 'metaKey'])('toggles with %s + K', (modifier) => {
    renderApp(<App />, '/');
    fireEvent.keyDown(window, { key: 'k' });
    expect(palette()).toBeNull();

    // The browser must not handle the shortcut itself
    expect(fireEvent.keyDown(window, { key: 'k', [modifier]: true })).toBe(false);
    expect(palette()).not.toBeNull();
    fireEvent.keyDown(window, { key: 'k', [modifier]: true });
    expect(palette()).toBeNull();
  });

  it('opens a tool and closes', async () => {
    const { user, location } = renderApp(<App />, '/');
    await user.keyboard('{Control>}k{/Control}');
    await user.type(palette()!, 'cron{Enter}');
    expect(location().pathname).toBe('/cron/');
    expect(palette()).toBeNull();
    expectTool('cron', 'en-US');
  });
});
