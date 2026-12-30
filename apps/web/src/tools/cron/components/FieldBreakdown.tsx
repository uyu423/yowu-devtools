import { Badge } from '@/components/ui/Badge';
import { Disclosure } from '@/components/ui/Disclosure';
import { useI18n } from '@/hooks/useI18nHooks';
import { FIELD_LABEL_KEYS } from '../labels';
import type { ParsedCronField } from '../types';

function describeField(
  { raw, description }: ParsedCronField,
  t: (key: string) => string
): string {
  if (!description) return raw.split(',').join(', ');
  return Object.entries(description.params ?? {}).reduce(
    (text, [name, value]) => text.replace(`{${name}}`, () => value),
    t(`tool.cron.fieldDescription.${description.code}`)
  );
}

export function FieldBreakdown({
  fields,
  isOpen,
  onToggle,
}: {
  fields: ParsedCronField[];
  isOpen: boolean;
  onToggle: (isOpen: boolean) => void;
}) {
  const { t } = useI18n();
  return (
    <Disclosure
      title={t('tool.cron.fieldBreakdown')}
      headingLevel={2}
      isOpen={isOpen}
      onToggle={onToggle}
      contentClassName="grid grid-cols-2 gap-3 text-sm md:grid-cols-3"
    >
      {fields.map((field, idx) => (
        <div key={idx} className="min-w-0 [overflow-wrap:anywhere]">
          <div className="text-xs font-medium text-muted">
            {t(`tool.cron.${FIELD_LABEL_KEYS[field.type]}`)}
          </div>
          <div translate="no" className="font-mono text-foreground">
            {field.raw}
          </div>
          <div className="text-xs text-muted">{describeField(field, t)}</div>
          {field.hasSpecialTokens && (
            <div className="mt-1 flex flex-wrap gap-1">
              {field.specialTokens.map((token, tidx) => (
                <Badge key={tidx} tone="info">
                  {token.symbol}
                </Badge>
              ))}
            </div>
          )}
        </div>
      ))}
    </Disclosure>
  );
}
