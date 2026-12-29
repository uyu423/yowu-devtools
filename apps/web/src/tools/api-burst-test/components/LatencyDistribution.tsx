import { useId } from 'react';
import { HelpTip } from '@/components/ui/HelpTip';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatDuration } from '@/lib/format';
import type { LatencyMetrics } from '../types';
import { ResultSection } from './ResultSection';

const PERCENTILES = [
  { share: 10, name: 'p10' },
  { share: 25, name: 'p25' },
  { share: 50, name: 'p50', hasHelp: true },
  { share: 75, name: 'p75' },
  { share: 90, name: 'p90', hasHelp: true },
  { share: 95, name: 'p95', hasHelp: true },
  { share: 99, name: 'p99', hasHelp: true },
] as const;

/** Time within which a share of the requests was answered */
export function LatencyDistribution({ latency }: { latency: LatencyMetrics }) {
  const { t, locale } = useI18n();
  const id = useId();
  return (
    <ResultSection title={t('tool.apiBurstTest.results.latencyDistribution')}>
      <dl className="divide-y divide-line tabular-nums">
        {PERCENTILES.map((percentile) => {
          const { share, name } = percentile;
          const value = latency[name];
          return (
            value !== undefined && (
              <div key={name} className="flex min-h-8 items-center gap-2">
                <dt className="flex items-center gap-1 text-muted">
                  <span id={`${id}-${name}`}>{share}%</span>
                  {'hasHelp' in percentile && (
                    <HelpTip
                      content={t(`tool.apiBurstTest.tooltip.${name}`)}
                      labelId={`${id}-${name}`}
                    />
                  )}
                </dt>
                <dd className="ml-auto font-medium">
                  {t('tool.apiBurstTest.results.withinDuration').replace(
                    '{duration}',
                    formatDuration(value, locale)
                  )}
                </dd>
              </div>
            )
          );
        })}
      </dl>
    </ResultSection>
  );
}
