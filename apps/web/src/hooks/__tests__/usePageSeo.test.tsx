import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '@/App';
import { buildLocalePath } from '@/lib/i18nUtils';
import '@/test/loadTools';
import { renderApp } from '@/test/renderApp';
import {
  expectHeadingOrder,
  fetchSiteFile,
  fileOf,
  linesOf,
  locales,
  pages,
  parse,
  seoOf,
} from '@/test/sitePages';

const TAGS = 'title, meta, link';

/** Puts the tags of a generated page into the document */
function load(address: string) {
  document.head.querySelectorAll(TAGS).forEach((tag) => tag.remove());
  const { doc } = pages.find((page) => page.address === address)!;
  doc.head
    .querySelectorAll(TAGS)
    .forEach((tag) => document.head.append(tag.cloneNode(true)));
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(fetchSiteFile));
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  // jsdom has no canvas; Image Studio asks it for the supported formats
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
    'data:image/png;base64,'
  );
});
afterEach(() =>
  document.head.querySelectorAll(TAGS).forEach((tag) => tag.remove())
);

const textAndLink = (element: Element) => [
  element.textContent,
  element.querySelector('a')?.getAttribute('href') ??
    element.getAttribute('href'),
];

it.each(locales)(
  'shows what the HTML of each page says in %s',
  { timeout: 180_000 },
  async (locale) => {
    for (const { doc, address, path } of pages.filter(
      (page) => page.locale === locale
    )) {
      // Start from the tags of another page, so that they have to change
      load(path === '/' ? '/uuid/' : '/');
      const { unmount } = renderApp(<App />, address);
      expect(seoOf(document), address).toEqual(seoOf(doc));

      // No role queries here: they check the visibility of every element, which
      // doubled the time of this test
      const main = document.querySelector('main')!;
      const root = doc.getElementById('static-content')!;
      if (path === '/') {
        // On the home page each tool is one large link
        const list = root.querySelector('ul:last-of-type')!;
        const cards = [...main.querySelectorAll('a.group')];
        expect(cards.map(textAndLink)).toEqual(
          [...list.children].map(textAndLink)
        );
        list.remove();
        // The app shows more, for example shortcuts, but nothing is missing
        const shown = linesOf(main);
        let position = -1;
        for (const line of linesOf(root)) {
          const next = shown.indexOf(line, position + 1);
          expect(next, `${address}: ${line}`).toBeGreaterThan(position);
          position = next;
        }
      } else {
        const [home, homeLink, name, description, ...below] = linesOf(root);
        // In the app the link to the home page is at the top of the sidebar
        expect(homeLink).toBe(`${home} -> ${buildLocalePath(locale, '/')}`);
        expect(linesOf(document.body)).toContain(homeLink);
        expect(linesOf(main).slice(0, 2), address).toEqual([name, description]);

        const heading = await within(main).findByText(
          doc.querySelector('h2')!.textContent!,
          { selector: 'h2' }
        );
        const section = heading.closest('section')!.parentElement!;
        expect(linesOf(section), address).toEqual(below);
        expect(below.length).toBeGreaterThan(12);
      }
      expectHeadingOrder(document.body, address);
      unmount();
    }
  }
);

it('follows navigation and language changes', async () => {
  load('/');
  const { user, location } = renderApp(<App />, '/');
  const expectPage = (address: string) => {
    expect(location().pathname).toBe(address);
    expect(seoOf(document)).toEqual(seoOf(parse(fileOf(address))));
  };
  expectPage('/');
  await user.click(
    within(screen.getByRole('main')).getByText('Time Converter')
  );
  expectPage('/time/');
  await user.click(screen.getByText('English'));
  await user.click(screen.getByText('日本語'));
  expectPage('/ja-JP/time/');
});
