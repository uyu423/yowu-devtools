import { useContext } from 'react';
import { I18nContext } from '@/hooks/i18nContext';
import { DEFAULT_LOCALE } from '@/lib/constants';
import { textLoader } from '@/lib/textLoader';

const englishText = (key: string) =>
  key
    .split('.')
    .reduce<unknown>(
      (value, part) => (value as Record<string, unknown> | undefined)?.[part],
      textLoader.get(DEFAULT_LOCALE)
    ) as string;

/**
 * Translations for basic components that also work without an I18nProvider,
 * where they fall back to English. It must have been loaded before.
 */
export function useOptionalI18n() {
  const i18n = useContext(I18nContext);
  return {
    t: i18n?.t ?? englishText,
    locale: i18n?.locale ?? DEFAULT_LOCALE,
  };
}
