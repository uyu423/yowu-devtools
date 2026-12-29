import { useI18n } from '@/hooks/useI18nHooks';
import { formatDuration, formatNumber } from '@/lib/format';
import type {
  LatencyMetrics,
  NetworkTimingInfo as NetworkTiming,
} from '../types';
import { ResultSection } from './ResultSection';
import { Stat, StatGrid } from './Stat';

/** Above this average, the queue of the browser distorts the result */
const LONG_QUEUE_MS = 10;

const PROTOCOLS: Record<string, string> = { h2: 'HTTP/2', h3: 'HTTP/3' };

interface NetworkTimingInfoProps {
  networkTiming: NetworkTiming;
  toolLatency: LatencyMetrics;
}

/** Times of the browser itself, to compare with the latency that the tool measures */
export function NetworkTimingInfo({
  networkTiming,
  toolLatency,
}: NetworkTimingInfoProps) {
  const { t, locale } = useI18n();
  const {
    protocol,
    avgNetworkLatencyMs,
    avgStalledMs,
    sampleCount,
    hasTimingAllowOrigin,
  } = networkTiming;
  const text = (key: string) => t(`tool.apiBurstTest.networkTiming.${key}`);
  const isQueueLong = avgStalledMs !== null && avgStalledMs > LONG_QUEUE_MS;

  return (
    <ResultSection
      title={text('title')}
      help={t('tool.apiBurstTest.tooltip.networkTiming')}
    >
      {!protocol && avgNetworkLatencyMs === null && avgStalledMs === null ? (
        <div className="text-muted">
          <p>{text('noData')}</p>
          <p className="text-xs">{text('noDataNote')}</p>
        </div>
      ) : (
        <StatGrid>
          <Stat
            label={text('protocol')}
            value={
              protocol
                ? (PROTOCOLS[protocol.toLowerCase()] ?? protocol.toUpperCase())
                : text('protocolUnknown')
            }
            note={protocol ? undefined : text('protocolNote')}
          />
          <Stat
            label={text('toolLatency')}
            value={formatDuration(toolLatency.avg, locale)}
            help={text('toolLatencyNote')}
          />
          {avgNetworkLatencyMs !== null && (
            <Stat
              label={text('avgNetworkLatency')}
              value={formatDuration(avgNetworkLatencyMs, locale)}
            />
          )}
          {avgStalledMs !== null && (
            <Stat
              label={text('avgStalled')}
              value={formatDuration(avgStalledMs, locale)}
              help={t('tool.apiBurstTest.tooltip.stalledTime')}
              note={isQueueLong ? text('highQueueTime') : undefined}
              tone={isQueueLong ? 'warning' : undefined}
            />
          )}
        </StatGrid>
      )}
      {sampleCount > 0 && (
        <p className="text-xs text-muted">
          {text('sampleCount')}: {formatNumber(sampleCount, locale)}
          {!hasTimingAllowOrigin && ` ${text('limitedData')}`}
        </p>
      )}
    </ResultSection>
  );
}
