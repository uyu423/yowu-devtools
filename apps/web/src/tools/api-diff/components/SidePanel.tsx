import { useState } from 'react';
import { Download, Send } from 'lucide-react';
import { CodeView } from '@/components/common/CodeView';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { JsonTreeView } from '@/components/common/JsonTreeView';
import { KeyValueTable } from '@/components/common/KeyValueTable';
import { Notice } from '@/components/common/Notice';
import { Panel } from '@/components/common/Panel';
import { PlainText } from '@/components/common/PlainText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Spinner } from '@/components/ui/Spinner';
import { Tabs } from '@/components/ui/Tabs';
import { useI18n } from '@/hooks/useI18nHooks';
import { downloadFile } from '@/lib/download';
import { formatDuration, formatFileSize } from '@/lib/format';
import { formatStatus, getStatusTone } from '@/lib/http/status';
import { TIMEOUT_MS } from '../hooks/useApiDiffExecutor';
import type { ResponseError, ResponseSide, ResponseTab } from '../types';
import type { FormattedBody } from '../utils/comparison';

const ERROR_KEYS: Record<ResponseError['code'], string> = {
  CORS_ERROR: 'tool.apiTester.errorCors',
  TIMEOUT: 'tool.apiDiff.timeout',
  CANCELLED: 'tool.apiTester.errorCancelled',
  NETWORK_ERROR: 'tool.apiTester.errorNetwork',
  PERMISSION_DENIED: 'tool.apiTester.errorPermissionDenied',
  UNKNOWN: 'tool.apiTester.errorUnknown',
};

interface SidePanelProps {
  side: 'A' | 'B';
  domain: string;
  /** The request to this domain as a cURL command */
  curl: string;
  response: ResponseSide | null;
  /** Prepared by the comparison. Null if the body is not JSON, undefined if unknown. */
  formatted?: FormattedBody | null;
  /** The request is running or its response is being compared */
  isLoading: boolean;
  activeTab: ResponseTab;
  onTabChange: (tab: ResponseTab) => void;
}

/** Response of one of the domains. All states have the same height, so that the page stays. */
export function SidePanel({
  side,
  domain,
  curl,
  response,
  formatted,
  isLoading,
  activeTab,
  onTabChange,
}: SidePanelProps) {
  const { t, locale } = useI18n();
  const [viewMode, setViewMode] = useState<'tree' | 'pretty'>('tree');

  const title = `${t('tool.apiDiff.response')} ${side}`;
  const getTabLabel = (tab: ResponseTab) => t(`tool.apiDiff.tabs.${tab}`);
  const { rawBody = null, headers = {} } = response ?? {};

  // JSON is always copied formatted from the first tab
  const textToCopy = {
    body: formatted?.text ?? rawBody ?? '',
    headers: Object.entries(headers)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n'),
    raw: rawBody ?? '',
    curl,
  }[activeTab];

  const renderText = (text: string | null) =>
    text ? (
      <PlainText text={text} label={title} />
    ) : (
      <EmptyState className="h-full">{t('tool.apiDiff.noBody')}</EmptyState>
    );

  const renderBody = () => {
    if (!formatted) {
      return (
        <div className="flex h-full flex-col">
          {formatted === null && rawBody && (
            <Notice className="mx-3 mt-3">
              {t('tool.apiDiff.notValidJson')}
            </Notice>
          )}
          <div className="min-h-0 flex-1">{renderText(rawBody)}</div>
        </div>
      );
    }
    return viewMode === 'tree' ? (
      <JsonTreeView
        text={formatted.text}
        lines={formatted.lines}
        marks={formatted.marks}
        expandLevel={Infinity}
        className="h-full p-3"
      />
    ) : (
      <CodeView text={formatted.text} label={title} />
    );
  };

  const renderContent = () => {
    if (activeTab === 'curl') return renderText(curl);
    if (isLoading) {
      return <Spinner label={t('common.processing')} className="h-full" />;
    }
    if (!response) {
      return (
        <EmptyState icon={Send} className="h-full">
          {t('tool.apiDiff.noResponseYet')}
        </EmptyState>
      );
    }
    if (response.error && !response.status) {
      const { code, message, origin } = response.error;
      return (
        <ErrorBanner
          message={t(ERROR_KEYS[code])
            .replace('{seconds}', String(TIMEOUT_MS / 1000))
            .replace('{origin}', () => origin ?? domain)}
          technicalDetails={message}
          className="m-3"
        />
      );
    }
    switch (activeTab) {
      case 'body':
        return renderBody();
      case 'raw':
        return renderText(rawBody);
      case 'headers':
        return Object.keys(headers).length > 0 ? (
          <KeyValueTable
            label={t('tool.apiDiff.headers')}
            keyLabel={t('common.keyValue.header')}
            rows={Object.entries(headers).map(([key, value]) => ({
              key,
              value,
            }))}
          />
        ) : (
          <EmptyState className="h-full">
            {t('tool.apiDiff.noHeaders')}
          </EmptyState>
        );
    }
  };

  return (
    <Panel
      title={title}
      summary={
        response && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 py-1 text-xs text-muted tabular-nums">
            {response.status ? (
              <Badge tone={getStatusTone(response.status)}>
                {formatStatus(response.status)}
              </Badge>
            ) : (
              <Badge tone="danger">{t('common.error')}</Badge>
            )}
            {response.elapsedMs !== null && (
              <span>{formatDuration(response.elapsedMs, locale)}</span>
            )}
            {response.sizeBytes !== null && (
              <span>{formatFileSize(response.sizeBytes, locale)}</span>
            )}
            {response.method && (
              <span>
                {response.method === 'extension'
                  ? t('tool.apiDiff.viaExtension')
                  : t('tool.apiDiff.viaDirect')}
              </span>
            )}
          </div>
        )
      }
      actions={
        <>
          {rawBody && (
            <Button
              size="sm"
              icon={Download}
              onClick={() =>
                downloadFile(
                  rawBody,
                  `response-${side.toLowerCase()}.json`,
                  'application/json'
                )
              }
            >
              {t('common.downloadJson')}
            </Button>
          )}
          <CopyButton
            size="sm"
            value={textToCopy}
            label={t('common.copyItem').replace(
              '{name}',
              `${title} (${getTabLabel(activeTab)})`
            )}
          />
        </>
      }
      className="h-112"
      contentClassName="flex min-h-0 flex-col"
    >
      {domain && (
        <p
          title={domain}
          className="truncate px-3 pt-2 font-mono text-xs text-muted"
        >
          {domain}
        </p>
      )}
      <Tabs
        label={title}
        tabs={(['body', 'headers', 'raw', 'curl'] as const).map((value) => ({
          value,
          label: getTabLabel(value),
        }))}
        value={activeTab}
        onChange={onTabChange}
        className="min-h-0 flex-1"
        panelClassName="min-h-0 flex-1 overflow-auto"
        actions={
          activeTab === 'body' &&
          formatted && (
            <div className="ml-auto px-2 py-0.5">
              <SegmentedControl
                size="sm"
                label={t('common.view')}
                options={[
                  { value: 'tree', label: t('tool.apiDiff.viewTree') },
                  { value: 'pretty', label: t('tool.apiDiff.viewPretty') },
                ]}
                value={viewMode}
                onChange={setViewMode}
              />
            </div>
          )
        }
      >
        {renderContent()}
      </Tabs>
    </Panel>
  );
}
