import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '@/App';
import { renderApp } from '@/test/renderApp';
import {
  expectHeadingOrder,
  fileOf,
  locales,
  pages,
  parse,
  seoOf,
} from '@/test/sitePages';

const TAGS = 'title, meta, link';

/** Puts the tags of a generated page into the document */
function load(address: string) {
  document.head.querySelectorAll(TAGS).forEach((tag) => tag.remove());
  document.head.append(...parse(fileOf(address)).head.querySelectorAll(TAGS));
}

beforeEach(() => {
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

it.each(locales)(
  'has the titles, heading and description of the HTML in %s',
  { timeout: 180_000 },
  (locale) => {
    for (const { doc, address, path } of pages.filter(
      (page) => page.locale === locale
    )) {
      // Start from the tags of another page, so that they have to change
      load(path === '/' ? '/uuid/' : '/');
      const { unmount } = renderApp(<App />, address);
      expect(seoOf(document), address).toEqual(seoOf(doc));

      const main = screen.getByRole('main');
      expectHeadingOrder(document.body, address);
      const heading = main.querySelector('h1')!.textContent!;
      const name = doc.querySelector('h1')!.textContent!;
      // The home page has the version next to its name
      if (path === '/') expect(heading.startsWith(name)).toBe(true);
      else expect(heading, address).toBe(name);
      expect(main.textContent, address).toContain(
        doc.querySelector('h1 + p')!.textContent!
      );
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
