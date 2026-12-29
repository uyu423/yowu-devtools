import { useI18n } from '@/hooks/useI18nHooks';
import {
  formatDecimals,
  formatDuration,
  formatNumber,
  formatPercent,
} from '@/lib/format';
import type { BurstTestResults } from '../types';
import { Stat, StatGrid } from './Stat';

/** The four figures to look at first */
export function SummaryCards({ results }: { results: BurstTestResults }) {
  const { t, locale } = useI18n();
  const { totalRequests, failedRequests, rps, latency } = results;
  return (
    <StatGrid>
      <Stat
        label={t('tool.apiBurstTest.results.totalRequests')}
        value={formatNumber(totalRequests, locale)}
      />
      <Stat
        label={t('tool.apiBurstTest.results.rps')}
        value={formatDecimals(rps, locale, 2)}
        unit={t('tool.apiBurstTest.results.perSecond')}
        help={t('tool.apiBurstTest.tooltip.rps')}
      />
      <Stat
        label={t('tool.apiBurstTest.results.p95Latency')}
        value={formatDuration(latency.p95, locale)}
        help={t('tool.apiBurstTest.tooltip.p95')}
      />
      <Stat
        label={t('tool.apiBurstTest.results.errorRate')}
        value={formatPercent(failedRequests, totalRequests, locale)}
        tone={failedRequests > 0 ? 'danger' : 'success'}
        help={t('tool.apiBurstTest.tooltip.errorRate')}
      />
    </StatGrid>
  );
}
