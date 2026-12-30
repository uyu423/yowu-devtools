import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';
import type { TextSegment } from '../textDiff';

/** The underline shows the change without colour, also below spaces */
const REMOVED = 'bg-danger-surface text-danger-text decoration-danger-border';
const ADDED =
  'bg-success-surface text-success-text underline decoration-success-border';

const TEXT = 'p-3 font-mono text-sm break-words whitespace-pre-wrap text-foreground';

function DiffPane({
  label,
  type,
  segments,
}: {
  label: string;
  type: 'left' | 'right';
  segments: TextSegment[];
}) {
  return (
    <div className="min-w-0">
      <h3 className="border-b border-line px-3 py-1.5 text-xs font-semibold text-muted">
        {label}
      </h3>
      <pre translate="no" className={TEXT}>
        {segments.map((segment, idx) => {
          const { op } = segment;
          const text = segment[type];
          if (!text) return null;
          const highlight =
            op === 0 ? '' : op === -1 ? cn(REMOVED, 'underline') : ADDED;
          return (
            <span key={`${type}-${idx}`} className={highlight}>
              {text}
            </span>
          );
        })}
      </pre>
    </div>
  );
}

export function SplitPanes({ segments }: { segments: TextSegment[] }) {
  const { t } = useI18n();
  return (
    <div className="grid xl:grid-cols-2 xl:divide-x xl:divide-line">
      <DiffPane label={t('tool.diff.original')} type="left" segments={segments} />
      <DiffPane label={t('tool.diff.modified')} type="right" segments={segments} />
    </div>
  );
}

export function UnifiedPane({ segments }: { segments: TextSegment[] }) {
  return (
    <pre translate="no" className={TEXT}>
      {segments.map(({ op, left, right }, idx) => {
        const style =
          op === 0 ? '' : op === 1 ? ADDED : cn(REMOVED, 'line-through');
        const prefix = op === 0 ? '' : op === 1 ? '+ ' : '- ';
        return (
          <span key={idx} className={style}>
            {prefix}
            {right || left}
          </span>
        );
      })}
    </pre>
  );
}
