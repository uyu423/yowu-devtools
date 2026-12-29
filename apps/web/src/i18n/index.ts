// All languages at once, for the build and the tests. The app loads only the
// language it shows (src/lib/textLoader.ts), so it must import only types here.
// Relative, because the build (vite.config.ts) reads the locale files too
import type { LocaleCode } from '../lib/constants';
import { enUS as en, type I18nResource } from './en-US';
import { koKR as ko } from './ko-KR';
import { jaJP as ja } from './ja-JP';
import { withPageNames, type NamedI18nResource } from './pageNames';
import { zhCN as zh } from './zh-CN';
import { esES as es } from './es-ES';

// Re-export type from en-US (source of truth)
export type { I18nResource, NamedI18nResource };

export type I18nResources = Record<LocaleCode, NamedI18nResource>;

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
