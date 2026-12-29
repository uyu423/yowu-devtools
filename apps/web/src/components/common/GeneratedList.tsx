import { Badge, type Tone } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatNumber } from '@/lib/format';
import { Panel } from './Panel';

export interface GeneratedItem {
  value: string;
  /** Short judgement next to the value */
  badge?: { text: string; tone: Tone };
}

interface GeneratedListProps {
  title: string;
  /** Explanation behind a help button next to the title */
  help?: string;
  items: GeneratedItem[];
  /** Texts of the toasts */
  copyMessage: string;
  copyAllMessage: string;
}

/** Result of a generator: one row per value with its own copy button */
export function GeneratedList({
  title,
  help,
  items,
  copyMessage,
  copyAllMessage,
}: GeneratedListProps) {
  const { t, locale } = useI18n();
  const isSingle = items.length === 1;

  return (
    <Panel
      title={title}
      help={help}
      summary={<Badge>{formatNumber(items.length, locale)}</Badge>}
      actions={
        <CopyButton
          value={items.map(({ value }) => value).join('\n')}
          label={t('common.copyAll')}
          message={copyAllMessage}
          hasText
          size="sm"
          className="my-0.5 pointer-coarse:min-h-11"
        />
      }
      contentClassName="max-h-100 overflow-y-auto"
    >
      <ol className="divide-y divide-line">
        {items.map(({ value, badge }, index) => (
          <li
            key={index}
            className="flex min-h-11 items-center gap-3 px-3 py-1 hover:bg-surface-hover"
          >
            {!isSingle && (
              <span className="w-6 shrink-0 text-right text-xs text-muted tabular-nums">
                {index + 1}
              </span>
            )}
            <code
              translate="no"
              className="min-w-0 flex-1 font-mono text-sm break-all"
            >
              {value}
            </code>
            {badge && <Badge tone={badge.tone}>{badge.text}</Badge>}
            <CopyButton
              value={value}
              label={
                isSingle
                  ? undefined
                  : t('common.copyItem').replace('{name}', String(index + 1))
              }
              message={copyMessage}
              size="sm"
              className="pointer-coarse:size-11"
            />
          </li>
        ))}
      </ol>
    </Panel>
  );
}
