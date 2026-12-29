import { AlertTriangle, CircleX } from 'lucide-react';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface Issue {
  id: string;
  text: string;
  isError?: boolean;
}

interface IssueListProps {
  title: string;
  issues: Issue[];
}

const MAX_SHOWN = 20;

/**
 * Errors and warnings about parts of a result that is shown anyway. Render it
 * also without issues: only a region that exists announces what appears in it.
 */
export function IssueList({ title, issues }: IssueListProps) {
  const { t, locale } = useI18n();
  const hasErrors = issues.some(({ isError }) => isError);
  return (
    <div aria-live="polite">
      {issues.length > 0 && (
        <div
          className={cn(
            'rounded-lg border px-3 py-2 text-sm',
            hasErrors
              ? 'border-danger-border bg-danger-surface text-danger-text'
              : 'border-warning-border bg-warning-surface text-warning-text'
          )}
        >
          <p className="font-semibold">{title}</p>
          <ul className="mt-1 space-y-1">
            {issues.slice(0, MAX_SHOWN).map(({ id, text, isError }) => {
              const Icon = isError ? CircleX : AlertTriangle;
              return (
                <li key={id} className="flex items-start gap-2">
                  <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{text}</span>
                </li>
              );
            })}
          </ul>
          {issues.length > MAX_SHOWN && (
            <p className="mt-1">
              {t('common.moreItems').replace(
                '{count}',
                formatNumber(issues.length - MAX_SHOWN, locale)
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
