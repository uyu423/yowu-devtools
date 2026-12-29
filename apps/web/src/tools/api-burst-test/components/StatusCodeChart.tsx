import { Badge, type Tone } from '@/components/ui/Badge';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatNumber, formatPercent } from '@/lib/format';
import { formatStatus, getStatusTone } from '@/lib/http/status';
import { cn } from '@/lib/utils';
import { ResultSection } from './ResultSection';

const BARS: Record<Tone, string> = {
  success: 'bg-success-border',
  info: 'bg-info-border',
  warning: 'bg-warning-border',
  danger: 'bg-danger-border',
  neutral: 'bg-control',
};

interface StatusCodeChartProps {
  statusCodes: Record<number, number>;
}

/** Share of each status among the answers */
export function StatusCodeChart({ statusCodes }: StatusCodeChartProps) {
  const { t, locale } = useI18n();
  // Numbers as keys of an object are in ascending order
  const rows = Object.entries(statusCodes).map(([code, count]) => ({
    code: Number(code),
    count,
  }));
  const total = rows.reduce((sum, { count }) => sum + count, 0);

  return (
    <ResultSection title={t('tool.apiBurstTest.results.statusCodes')}>
      {rows.length === 0 ? (
        <p className="text-muted">{t('tool.apiBurstTest.results.noData')}</p>
      ) : (
        <>
          {/* The list below says the same */}
          <div aria-hidden className="flex h-4 gap-0.5 overflow-hidden rounded-sm">
            {rows.map(({ code, count }) => (
              <div
                key={code}
                className={cn('min-w-1', BARS[getStatusTone(code)])}
                style={{ width: `${(count / total) * 100}%` }}
              />
            ))}
          </div>
          <ul className="space-y-1">
            {rows.map(({ code, count }) => (
              <li
                key={code}
                className="flex flex-wrap items-center justify-between gap-x-2"
              >
                <Badge tone={getStatusTone(code)}>{formatStatus(code)}</Badge>{' '}
                <span className="text-muted tabular-nums">
                  {formatNumber(count, locale)} (
                  {formatPercent(count, total, locale)})
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </ResultSection>
  );
}
