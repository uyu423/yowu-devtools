// i18n resources index
// Relative, because the build (vite.config.ts) reads the locale files too
import type { LocaleCode } from '../lib/constants';
import { getPageName } from '../lib/seo';
import { enUS as en, type I18nResource } from './en-US';
import { koKR as ko } from './ko-KR';
import { jaJP as ja } from './ja-JP';
import { zhCN as zh } from './zh-CN';
import { esES as es } from './es-ES';

// Re-export type from en-US (source of truth)
export type { I18nResource };

type Tools = I18nResource['tool'];

/** The texts of a locale file and the h1 of each page */
export type NamedI18nResource = Omit<I18nResource, 'homepage' | 'tool'> & {
  homepage: I18nResource['homepage'] & { title: string };
  tool: { [Key in keyof Tools]: Tools[Key] & { title: string } };
};

export type I18nResources = Record<LocaleCode, NamedI18nResource>;

/**
 * Adds `homepage.title` and `tool.<key>.title`. They come from the titles for
 * search engines in `meta`, so the locale files do not contain them.
 */
function withPageNames(texts: I18nResource): NamedI18nResource {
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

export const enUS = withPageNames(en);
export const koKR = withPageNames(ko);
export const jaJP = withPageNames(ja);
export const zhCN = withPageNames(zh);
export const esES = withPageNames(es);

// Type-safe i18n resources map
// Each locale file uses `satisfies I18nResource` to ensure type compatibility
export const I18N: I18nResources = {
  'en-US': enUS,
  'ko-KR': koKR,
  'ja-JP': jaJP,
  'zh-CN': zhCN,
  'es-ES': esES,
};
