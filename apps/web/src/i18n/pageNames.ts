// Relative, because the build (vite.config.ts) reads this file too
import { getPageName } from '../lib/seo';
import type { I18nResource } from './en-US';

type Tools = I18nResource['tool'];

/** The texts of a locale file and the h1 of each page */
export type NamedI18nResource = Omit<I18nResource, 'homepage' | 'tool'> & {
  homepage: I18nResource['homepage'] & { title: string };
  tool: { [Key in keyof Tools]: Tools[Key] & { title: string } };
};

/**
 * Adds `homepage.title` and `tool.<key>.title`. They come from the titles for
 * search engines in `meta`, so the locale files do not contain them.
 */
export function withPageNames(texts: I18nResource): NamedI18nResource {
  const tools = Object.entries(texts.tool).map(([key, tool]) => [
    key,
    { ...tool, title: getPageName(texts.meta[key as keyof Tools].title) },
  ]);
  return {
    ...texts,
    homepage: { ...texts.homepage, title: getPageName(texts.meta.home.title) },
    tool: Object.fromEntries(tools) as NamedI18nResource['tool'],
  };
}
