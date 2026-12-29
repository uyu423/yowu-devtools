import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import { Download, Send } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { JsonTreeView } from '@/components/common/JsonTreeView';
import { KeyValueTable } from '@/components/common/KeyValueTable';
import { LargeTextView } from '@/components/common/LargeTextView';
import { OpenInJsonButton } from '@/components/common/OpenInJsonButton';
import { Panel } from '@/components/common/Panel';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Spinner } from '@/components/ui/Spinner';
import { Tabs } from '@/components/ui/Tabs';
import { useI18n } from '@/hooks/useI18nHooks';
import { useResolvedTheme } from '@/hooks/useThemeHooks';
import { base64ToBytes } from '@/lib/base64';
import { downloadFile } from '@/lib/download';
import { formatDuration, formatFileSize } from '@/lib/format';
import type { HttpFailure } from '@/lib/http';
import { formatStatus, getStatusTone } from '@/lib/http/status';
import { buildLocalePath } from '@/lib/i18nUtils';
import { indexTextLines } from '@/lib/jsonLines';
import type { ResponseData } from '../types';
import { parseResponseBody } from '../utils';

type ViewMode = 'tree' | 'pretty' | 'raw';

const ERROR_MESSAGE_KEYS: Record<string, string> = {
  TIMEOUT: 'errorTimeout',
  CANCELLED: 'errorCancelled',
  CORS_ERROR: 'errorCors',
  NETWORK_ERROR: 'errorNetwork',
  UNKNOWN_ERROR: 'errorUnknown',
  PERMISSION_DENIED: 'errorPermissionDenied',
  EXTENSION_ERROR: 'errorExtension',
};

const getBodySize = (body: ResponseData['body']): number => {
  if (!body?.data) return 0;
  if (body.kind === 'text') return new Blob([body.data]).size;
  const padding = /=*$/.exec(body.data)![0].length;
  return (body.data.length * 3) / 4 - padding;
};

interface ResponseViewerProps {
  response: ResponseData | null;
  isLoading?: boolean;
}

/** Fills its parent, which must have a height: every state scrolls inside */
export function ResponseViewer({ response, isLoading }: ResponseViewerProps) {
  const { t } = useI18n();

  if (response?.error && !response.status) {
    return <Failure error={response.error} timingMs={response.timingMs} />;
  }
  if (response && !isLoading) {
    return <Answer key={response.id} response={response} />;
  }
  return (
    <Panel title={t('common.request.response')} className="h-full">
      {isLoading ? (
        <Spinner
          label={t('tool.apiTester.sendingRequest')}
          className="h-full"
        />
      ) : (
        <EmptyState icon={Send} className="h-full">
          {t('tool.apiTester.sendRequestToSee')}
        </EmptyState>
      )}
    </Panel>
  );
}

/** The request got no answer */
function Failure({
  error,
  timingMs,
}: {
  error: HttpFailure;
  timingMs?: number;
}) {
  const { t, locale } = useI18n();
  const key = ERROR_MESSAGE_KEYS[error.code];
  const message = key
    ? t(`tool.apiTester.${key}`)
        .replace('{ms}', String(error.timeoutMs))
        .replace('{origin}', () => String(error.origin))
    : error.message;

  return (
    <div className="h-full space-y-2 overflow-y-auto">
      <ErrorBanner
        message={message}
        details={error.code}
        technicalDetails={error.details}
      />
      {timingMs !== undefined && (
        <p className="text-sm text-muted tabular-nums">
          {formatDuration(timingMs, locale)}
        </p>
      )}
    </div>
  );
}

/** Answer of the server, also with a status of 4xx or 5xx */
function Answer({ response }: { response: ResponseData }) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'body' | 'headers'>('body');
  const [viewMode, setViewMode] = useState<ViewMode>('tree');

  const { status, statusText, headers = {}, body, timingMs, method } = response;
  const contentType = headers['content-type'];
  const parsedBody = useMemo(
    () => (body ? parseResponseBody(body, contentType) : null),
    [body, contentType]
  );
  const bodySize = useMemo(() => getBodySize(body), [body]);
  const isFile = parsedBody?.type === 'image' || parsedBody?.type === 'binary';

  // The visible tab. JSON is always copied formatted, files as Base64.
  const textToCopy =
    activeTab === 'headers'
      ? Object.entries(headers)
          .map(([key, value]) => `${key}: ${value}`)
          .join('\n')
      : ((isFile ? body?.data : parsedBody?.data) ?? '');

  const facts = [
    timingMs !== undefined && formatDuration(timingMs, locale),
    bodySize > 0 && formatFileSize(bodySize, locale),
    contentType?.split(';')[0],
    method && t('tool.apiTester.viaMethod').replace('{method}', method),
  ].filter((fact) => fact !== false && !!fact);

  const openInYamlConverter = () =>
    navigate(buildLocalePath(locale, '/yaml'), {
      state: { source: parsedBody?.data, direction: 'yaml2json', indent: 2 },
    });

  return (
    <Panel
      title={t('common.request.response')}
      summary={
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 py-1 text-xs text-muted tabular-nums">
          {status !== undefined && (
            <Badge tone={getStatusTone(status)}>
              {formatStatus(status, statusText)}
            </Badge>
          )}
          {facts.map((fact) => (
            <span key={fact as string} className="[overflow-wrap:anywhere]">
              {fact}
            </span>
          ))}
        </div>
      }
      className="h-full"
      contentClassName="flex min-h-0 flex-col"
    >
      <Tabs
        label={t('common.request.response')}
        tabs={[
          { value: 'body', label: t('tool.apiTester.responseBody') },
          {
            value: 'headers',
            label: t('tool.apiTester.responseHeaders'),
            count: Object.keys(headers).length,
          },
        ]}
        value={activeTab}
        onChange={setActiveTab}
        className="min-h-0 flex-1"
        panelClassName="min-h-0 flex-1 overflow-auto"
        actions={
          <div className="ml-auto flex flex-wrap items-center gap-1 px-2 py-0.5">
            {activeTab === 'body' && parsedBody?.type === 'json' && (
              <>
                <SegmentedControl
                  size="sm"
                  label={t('common.view')}
                  options={[
                    { value: 'tree', label: t('tool.apiTester.viewTree') },
                    { value: 'pretty', label: t('tool.apiTester.viewPretty') },
                    { value: 'raw', label: t('tool.apiTester.viewRaw') },
                  ]}
                  value={viewMode}
                  onChange={setViewMode}
                />
                <OpenInJsonButton value={parsedBody.data} />
              </>
            )}
            {activeTab === 'body' && parsedBody?.type === 'yaml' && (
              <Button size="sm" onClick={openInYamlConverter}>
                {t('tool.apiTester.openInYamlConverter')}
              </Button>
            )}
            <CopyButton value={textToCopy} size="sm" />
          </div>
        }
      >
        {activeTab === 'headers' && (
          <KeyValueTable
            label={t('tool.apiTester.responseHeaders')}
            keyLabel={t('common.keyValue.header')}
            rows={Object.entries(headers).map(([key, value]) => ({
              key,
              value,
            }))}
          />
        )}
        {activeTab === 'body' && parsedBody?.type === 'json' && (
          <JsonBody
            raw={body!.data}
            formatted={parsedBody.data}
            viewMode={viewMode}
          />
        )}
        {activeTab === 'body' && parsedBody?.type === 'yaml' && (
          <CodeView text={parsedBody.data} />
        )}
        {activeTab === 'body' && parsedBody?.type === 'text' && (
          <PlainText text={parsedBody.data} />
        )}
        {activeTab === 'body' && parsedBody?.type === 'image' && (
          <div className="flex justify-center p-3">
            <img
              src={parsedBody.data}
              alt={t('common.request.response')}
              className="max-w-full"
            />
          </div>
        )}
        {activeTab === 'body' && parsedBody?.type === 'binary' && (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-muted">
            <p>
              {t('tool.apiTester.binaryResponse')} (
              {formatFileSize(bodySize, locale)})
            </p>
            <Button
              icon={Download}
              onClick={() =>
                downloadFile(
                  new Blob([base64ToBytes(parsedBody.data)], {
                    type: contentType || 'application/octet-stream',
                  }),
                  'response.bin'
                )
              }
            >
              {t('tool.apiTester.downloadBinary')}
            </Button>
          </div>
        )}
      </Tabs>
    </Panel>
  );
}

interface JsonBodyProps {
  raw: string;
  formatted: string;
  viewMode: ViewMode;
}

function JsonBody({ raw, formatted, viewMode }: JsonBodyProps) {
  switch (viewMode) {
    case 'tree':
      return (
        <JsonTreeView
          text={formatted}
          expandLevel={Infinity}
          className="h-full p-3"
        />
      );
    case 'pretty':
      return <CodeView text={formatted} />;
    case 'raw':
      return <PlainText text={raw} />;
  }
}

function PlainText({ text }: { text: string }) {
  const { t } = useI18n();
  const lines = useMemo(() => indexTextLines(text), [text]);
  return (
    <LargeTextView
      text={text}
      lines={lines}
      label={t('tool.apiTester.responseBody')}
      className="h-full p-3"
    />
  );
}

/** Text with line numbers and lines that can be folded */
function CodeView({ text }: { text: string }) {
  const isDark = useResolvedTheme() === 'dark';
  return (
    <CodeMirror
      value={text}
      height="100%"
      theme={isDark ? oneDark : undefined}
      editable={false}
      basicSetup={{ lineNumbers: true, foldGutter: true }}
      className="h-full"
    />
  );
}
