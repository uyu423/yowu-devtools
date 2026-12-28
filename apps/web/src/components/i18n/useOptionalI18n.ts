import { useContext } from 'react';
import { I18nContext } from '@/hooks/i18nContext';
import { enUS } from '@/i18n';

const englishText = (key: string) =>
  key
    .split('.')
    .reduce<unknown>(
      (value, part) => (value as Record<string, unknown>)[part],
      enUS
    ) as string;

/**
 * Translations for basic components that also work without an I18nProvider,
 * where they fall back to English.
 */
export function useOptionalI18n() {
  return { t: useContext(I18nContext)?.t ?? englishText };
}
