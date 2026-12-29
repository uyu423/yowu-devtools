import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';

interface FileNameFieldsProps {
  suffix: string;
  onSuffixChange: (suffix: string) => void;
  /** Name of the exported file with this suffix */
  fileName: string;
}

export function FileNameFields({
  suffix,
  onSuffixChange,
  fileName,
}: FileNameFieldsProps) {
  const { t } = useI18n();
  return (
    <>
      <Field
        label={t('common.studio.suffix')}
        help={t('common.studio.suffixHelp')}
      >
        <Input
          value={suffix}
          onChange={(event) => onSuffixChange(event.target.value)}
          placeholder="_edited"
          isCode
        />
      </Field>
      <dl className="text-sm">
        <dt className="font-medium">{t('common.studio.outputFileName')}</dt>
        <dd className="mt-1 font-mono break-all">{fileName}</dd>
      </dl>
    </>
  );
}
