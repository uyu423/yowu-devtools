import type { I18nResource } from '@/i18n';
import { withPageNames, type NamedI18nResource } from '@/i18n/pageNames';
import { createChunkLoader } from './chunkLoader';
import { DEFAULT_LOCALE, type LocaleCode } from './constants';

const files: Record<LocaleCode, () => Promise<I18nResource>> = {
  'en-US': () => import('@/i18n/en-US').then((file) => file.enUS),
  'ko-KR': () => import('@/i18n/ko-KR').then((file) => file.koKR),
  'ja-JP': () => import('@/i18n/ja-JP').then((file) => file.jaJP),
  'zh-CN': () => import('@/i18n/zh-CN').then((file) => file.zhCN),
  'es-ES': () => import('@/i18n/es-ES').then((file) => file.esES),
};

/** The texts of each language */
export const textLoader = createChunkLoader<LocaleCode, NamedI18nResource>(
  'texts',
  async (locale) => withPageNames(await files[locale]())
);

/**
 * Loads the texts for the first render. I18nProvider needs them.
 * @returns false when the app cannot start: the page is reloading, or there is
 * nothing to show and the static content of the page has to do.
 */
export async function loadFirstTexts(locale: LocaleCode): Promise<boolean> {
  try {
    await textLoader.load(locale);
    return true;
  } catch {
    if (await textLoader.recover(locale, () => true)) return false;
  }
  try {
    // I18nProvider shows English then and tells that the language is missing
    await textLoader.load(DEFAULT_LOCALE);
    return true;
  } catch {
    // Set by the script in the page to hide the content (site-files.ts)
    document.documentElement.removeAttribute('data-js');
    return false;
  }
}
