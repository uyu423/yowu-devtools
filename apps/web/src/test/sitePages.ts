import { expect } from 'vitest';
import { SUPPORTED_LOCALES } from '@/lib/constants';
import { buildLocalePath } from '@/lib/i18nUtils';
import { tools } from '@/tools';
import template from '../../index.html?raw';
import { generateSiteFiles } from '../../site-files';

export { template };
export const files = generateSiteFiles(template, '2026-01-02');
export const locales = SUPPORTED_LOCALES.map(({ code }) => code);
export const toolPaths = ['/', ...tools.map(({ path }) => path)];
export const fileOf = (address: string) =>
  files[`${address.slice(1)}index.html`];
export const parse = (html: string) =>
  new DOMParser().parseFromString(html, 'text/html');

/** The pages the app has, with the HTML the build generates for them */
export const pages = locales.flatMap((locale) =>
  toolPaths.map((path) => {
    const address = buildLocalePath(locale, path);
    const html = fileOf(address);
    return { locale, path, address, html, doc: parse(html) };
  })
);

/** Content of a meta tag that must be there exactly once */
export function metaContent(doc: Document, selector: string): string {
  const tags = doc.querySelectorAll(`meta[${selector}]`);
  expect(tags, selector).toHaveLength(1);
  return tags[0].getAttribute('content')!;
}

export const seoOf = (doc: Document) => ({
  title: doc.title,
  titles: ['property="og:title"', 'name="twitter:title"'].map((tag) =>
    metaContent(doc, tag)
  ),
  descriptions: [
    'name="description"',
    'property="og:description"',
    'name="twitter:description"',
  ].map((tag) => metaContent(doc, tag)),
});

/** One h1, at the top, and no level left out on the way down */
export function expectHeadingOrder(root: ParentNode, page: string) {
  const levels = [...root.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(
    ({ tagName }) => Number(tagName[1])
  );
  expect(levels[0], page).toBe(1);
  expect(levels.filter((level) => level === 1), page).toHaveLength(1);
  levels.slice(1).forEach((level, index) => {
    expect(level - levels[index], page).toBeLessThanOrEqual(1);
  });
}
