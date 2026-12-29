import React from 'react';
import type { LocaleCode } from '@/lib/constants';
import type { NamedI18nResource } from '@/i18n/pageNames';

export interface I18nContextValue {
  locale: LocaleCode;
  t: (key: string) => string;
  setLocale: (locale: LocaleCode) => void;
  resources: NamedI18nResource;
}

export const I18nContext = React.createContext<I18nContextValue | undefined>(
  undefined
);

