import { Globe } from 'lucide-react';
import { useField } from '@/components/ui/fieldContext';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/hooks/useI18nHooks';
import { SUPPORTED_LOCALES, type LocaleCode } from '@/lib/constants';
import { textLoader } from '@/lib/textLoader';

const OPTIONS = SUPPORTED_LOCALES.map(({ code, nativeName }) => ({
  value: code as LocaleCode,
  label: nativeName as string,
}));

interface LanguageSelectorProps {
  /** Where the list has room */
  direction?: 'up' | 'down';
}

export function LanguageSelector({ direction = 'up' }: LanguageSelectorProps) {
  const { locale, setLocale, t } = useI18n();
  const { labelId } = useField();
  return (
    <Select
      className="w-full"
      size="md"
      direction={direction}
      icon={Globe}
      // A `Field` around it has a visible label
      label={labelId ? undefined : t('sidebar.selectLanguage')}
      value={locale}
      onChange={setLocale}
      onHighlight={(code) => textLoader.preload(code)}
      options={OPTIONS}
    />
  );
}
