import { useState } from 'react';
import { Flame } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { FileDownload } from '@/components/common/FileDownload';
import { Panel } from '@/components/common/Panel';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Tabs } from '@/components/ui/Tabs';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatDecimals, formatDuration, formatNumber } from '@/lib/format';
import { getRunShortcut } from '@/lib/platform';
import { toCsv, toSummaryText } from '../exportResults';
import type { BurstProgress, BurstTestResults, LoadMode } from '../types';
import { DetailedSummary } from './DetailedSummary';
import { ErrorsTable } from './ErrorsTable';
import { LatencyDistribution } from './LatencyDistribution';
import { LatencyHistogram } from './LatencyHistogram';
import { NetworkTimingInfo } from './NetworkTimingInfo';
import { StatusCodeChart } from './StatusCodeChart';
import { SummaryCards } from './SummaryCards';
import { TimeSeriesChart } from './TimeSeriesChart';

export type Run =
  | { status: 'idle' }
  | { status: 'running'; progress: BurstProgress; mode: LoadMode['type'] }
  /** The test itself broke off, not only its requests */
  | { status: 'failed' }
  | { status: 'done'; results: BurstTestResults };

/** Fills its parent, which must have a height: every state scrolls inside */
export function ResultPanel({ run }: { run: Run }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<'summary' | 'details'>('summary');

  switch (run.status) {
    case 'done':
      return <Result results={run.results} tab={tab} onTabChange={setTab} />;
    case 'failed':
      return <ErrorBanner message={t('tool.apiBurstTest.error.runFailed')} />;
    case 'running':
      return (
        <Panel title={t('common.result')} className="h-full">
          <Progress progress={run.progress} mode={run.mode} />
        </Panel>
      );
    case 'idle':
      return (
        <Panel title={t('common.result')} className="h-full">
          <EmptyState
            icon={Flame}
            action={
              <p>
                {getRunShortcut()} {t('tool.apiBurstTest.toRun')}
              </p>
            }
            className="h-full"
          >
            {t('tool.apiBurstTest.emptyState')}
          </EmptyState>
        </Panel>
      );
  }
}

function Progress({
  progress,
  mode,
}: {
  progress: BurstProgress;
  mode: LoadMode['type'];
}) {
  const { t, locale } = useI18n();
  const isCounted = mode === 'requests';
  const done = isCounted ? progress.completedRequests : progress.elapsedMs;
  const total = isCounted ? progress.totalRequests : progress.durationMs;
  const format = isCounted ? formatNumber : formatDuration;
  return (
    <div className="flex h-full flex-col justify-center gap-2">
      <ProgressBar
        label={t('tool.apiBurstTest.running')}
        value={(done / total) * 100}
      />
      <p className="flex flex-wrap justify-between gap-x-3 text-muted tabular-nums">
        <span>
          {format(done, locale)} / {format(total, locale)}
        </span>
        <span>
          {formatDecimals(progress.currentRps, locale, 1)}{' '}
          {t('tool.apiBurstTest.rpsUnit')}
        </span>
      </p>
    </div>
  );
}

interface ResultProps {
  results: BurstTestResults;
  tab: 'summary' | 'details';
  onTabChange: (tab: 'summary' | 'details') => void;
}

function Result({ results, tab, onTabChange }: ResultProps) {
  const { t } = useI18n();
  const fileName = `burst-test-results-${results.endTime}`;
  return (
    <Panel
      title={t('common.result')}
      actions={
        <>
          <CopyButton
            size="sm"
            label={t('tool.apiBurstTest.export.copySummary')}
            value={toSummaryText(results)}
          />
          <FileDownload
            size="sm"
            content={JSON.stringify(results, null, 2)}
            fileName={`${fileName}.json`}
            mimeType="application/json"
          >
            {t('tool.apiBurstTest.export.json')}
          </FileDownload>
          <FileDownload
            size="sm"
            content={toCsv(results)}
            fileName={`${fileName}.csv`}
            mimeType="text/csv"
          >
            {t('tool.apiBurstTest.export.csv')}
          </FileDownload>
        </>
      }
      className="h-full"
      contentClassName="flex min-h-0 flex-col"
    >
      <Tabs
        label={t('common.result')}
        tabs={[
          { value: 'summary', label: t('tool.apiBurstTest.results.summary') },
          { value: 'details', label: t('tool.apiBurstTest.results.details') },
        ]}
        value={tab}
        onChange={onTabChange}
        className="min-h-0 flex-1"
        panelClassName="min-h-0 flex-1 space-y-4 overflow-y-auto p-3"
      >
        {tab === 'summary' ? (
          <>
            <SummaryCards results={results} />
            <LatencyHistogram buckets={results.histogramBuckets} />
            <StatusCodeChart statusCodes={results.statusCodes} />
          </>
        ) : (
          <>
            <DetailedSummary results={results} />
            <NetworkTimingInfo
              networkTiming={results.networkTiming}
              toolLatency={results.latency}
            />
            {results.timeSeries.length > 0 && (
              <>
                <TimeSeriesChart data={results.timeSeries} metric="rps" />
                <TimeSeriesChart data={results.timeSeries} metric="latency" />
              </>
            )}
            <LatencyDistribution latency={results.latency} />
            <ErrorsTable
              errors={results.errors}
              totalRequests={results.totalRequests}
            />
          </>
        )}
      </Tabs>
    </Panel>
  );
}
