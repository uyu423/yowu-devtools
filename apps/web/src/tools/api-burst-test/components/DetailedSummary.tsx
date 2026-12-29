import { useI18n } from '@/hooks/useI18nHooks';
import {
  formatDecimals,
  formatDuration,
  formatFileSize,
  formatNumber,
  formatPercent,
} from '@/lib/format';
import type { BurstTestResults } from '../types';
import { ResultSection } from './ResultSection';
import { Stat, StatGrid } from './Stat';

export function DetailedSummary({ results }: { results: BurstTestResults }) {
  const { t, locale } = useI18n();
  const { totalRequests, successRequests, failedRequests, latency } = results;
  const text = (key: string) => t(`tool.apiBurstTest.results.${key}`);
  const timeOfDay = (timestamp: number) =>
    new Date(timestamp).toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  const percent = (part: number) => formatPercent(part, totalRequests, locale);

  return (
    <ResultSection title={text('detailedSummary')}>
      <StatGrid>
        <Stat label={text('startTime')} value={timeOfDay(results.startTime)} />
        <Stat label={text('endTime')} value={timeOfDay(results.endTime)} />
        <Stat
          label={text('totalTime')}
          value={formatDuration(results.totalTimeMs, locale)}
        />
        <Stat
          label={text('successFailure')}
          value={`${formatNumber(successRequests, locale)} / ${formatNumber(failedRequests, locale)}`}
          note={`${percent(successRequests)} / ${percent(failedRequests)}`}
          tone={failedRequests > 0 ? 'danger' : 'success'}
        />
        <Stat
          label={text('requestsPerSec')}
          value={formatDecimals(results.rps, locale, 2)}
          unit={t('tool.apiBurstTest.rpsUnit')}
        />
        <Stat
          label={text('peakRps')}
          value={formatDecimals(results.peakRps, locale, 2)}
          unit={t('tool.apiBurstTest.rpsUnit')}
        />
        <Stat
          label={text('fastest')}
          value={formatDuration(latency.min, locale)}
        />
        <Stat
          label={text('average')}
          value={formatDuration(latency.avg, locale)}
        />
        <Stat
          label={text('slowest')}
          value={formatDuration(latency.max, locale)}
        />
        <Stat
          label={text('totalData')}
          value={formatFileSize(results.totalDataBytes, locale)}
        />
      </StatGrid>
    </ResultSection>
  );
}
