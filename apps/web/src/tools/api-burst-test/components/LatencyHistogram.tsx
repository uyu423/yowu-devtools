import { useI18n } from '@/hooks/useI18nHooks';
import { formatDecimals, formatNumber } from '@/lib/format';
import type { HistogramBucket } from '../types';
import { ResultSection } from './ResultSection';

/** Number of requests by response time. Each row names the start of its range. */
export function LatencyHistogram({ buckets }: { buckets: HistogramBucket[] }) {
  const { t, locale } = useI18n();
  const maxCount = Math.max(...buckets.map(({ count }) => count));
  return (
    <ResultSection title={t('tool.apiBurstTest.results.histogram')}>
      {buckets.length === 0 ? (
        <p className="text-muted">{t('tool.apiBurstTest.results.noData')}</p>
      ) : (
        <ul className="space-y-1 text-xs tabular-nums">
          {buckets.map(({ rangeStart, count }) => (
            <li key={rangeStart} className="flex items-center gap-2">
              <span className="w-16 shrink-0 text-right text-muted">
                {formatDecimals(rangeStart / 1000, locale, 3)}s
              </span>{' '}
              <span className="w-12 shrink-0 text-right">
                {formatNumber(count, locale)}
              </span>
              <span aria-hidden className="h-3 min-w-0 flex-1">
                {count > 0 && (
                  <span
                    className="block h-full min-w-1 rounded-sm bg-accent"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </ResultSection>
  );
}
