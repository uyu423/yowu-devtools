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
  return { t: useContext(I18nContext)?.t ?? englishText };
}
