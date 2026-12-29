import { AlertTriangle, CircleX } from 'lucide-react';
import { useI18n } from '@/hooks/useI18nHooks';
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

/** Errors and warnings about parts of a result that is shown anyway */
export function IssueList({ title, issues }: IssueListProps) {
  const { t } = useI18n();
  if (!issues.length) return null;
  const hasErrors = issues.some(({ isError }) => isError);
  return (
    <div
      className={cn(
        'rounded-md border px-3 py-2 text-sm',
        hasErrors
          ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/30 text-red-800 dark:text-red-200'
          : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200'
      )}
    >
      <p className="font-semibold">{title}</p>
      <ul className="mt-1 space-y-1">
        {issues.slice(0, MAX_SHOWN).map(({ id, text, isError }) => {
          const Icon = isError ? CircleX : AlertTriangle;
          return (
            <li key={id} className="flex items-start gap-2">
              <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{text}</span>
            </li>
          );
        })}
      </ul>
      {issues.length > MAX_SHOWN && (
        <p className="mt-1">
          {t('common.moreItems').replace(
            '{count}',
            String(issues.length - MAX_SHOWN)
          )}
        </p>
      )}
    </div>
  );
}
