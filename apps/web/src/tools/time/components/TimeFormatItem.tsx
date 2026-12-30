import { CopyButton } from '@/components/ui/CopyButton';
import { useI18n } from '@/hooks/useI18nHooks';

export function TimeFormatItem({ label, value }: { label: string; value: string }) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-12 items-center justify-between gap-2 py-1">
      <div className="min-w-0 flex-1">
        <span className="font-medium">{label}</span>
        <div translate="no" className="font-mono text-xs break-all text-muted">
          {value}
        </div>
      </div>
      {value !== '-' && (
        <CopyButton
          size="sm"
          value={value}
          label={t('common.copyItem').replace('{name}', () => label)}
        />
      )}
    </div>
  );
}
