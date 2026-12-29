import { Globe } from 'lucide-react';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/hooks/useI18nHooks';
import { SUPPORTED_LOCALES, type LocaleCode } from '@/lib/constants';
import { textLoader } from '@/lib/textLoader';

const OPTIONS = SUPPORTED_LOCALES.map(({ code, nativeName }) => ({
  value: code as LocaleCode,
  label: nativeName as string,
}));

export function LanguageSelector() {
  const { locale, setLocale, t } = useI18n();
  return (
    <Select
      className="w-full"
      size="md"
      direction="up"
      icon={Globe}
      label={t('sidebar.selectLanguage')}
      value={locale}
      onChange={setLocale}
      onHighlight={(code) => textLoader.preload(code)}
      options={OPTIONS}
    />
  );
}
