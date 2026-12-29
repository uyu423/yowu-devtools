/**
 * ResponseViewer - Display API response with status, headers, and body
 */

import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Clock, Database, Download, FileCode2, FileJson, FileType, Send } from 'lucide-react';
import type { ResponseData } from '../types';
import { getStatusColor, getStatusText, formatBytes } from '../types';
import { base64ToBytes, parseResponseBody } from '../utils';
import { useResolvedTheme } from '@/hooks/useThemeHooks';
import { useI18n } from '@/hooks/useI18nHooks';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { JsonTreeView } from '@/components/common/JsonTreeView';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Spinner } from '@/components/ui/Spinner';
import { Tabs } from '@/components/ui/Tabs';
import { buildLocalePath } from '@/lib/i18nUtils';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';

interface ResponseViewerProps {
  response: ResponseData | null;
  isLoading?: boolean;
}

type ViewMode = 'tree' | 'pretty' | 'raw';
type TabType = 'body' | 'headers';

// Map error codes to i18n keys
const ERROR_MESSAGE_KEYS: Record<string, string> = {
  TIMEOUT: 'errorTimeout',
  CANCELLED: 'errorCancelled',
  CORS_ERROR: 'errorCors',
  NETWORK_ERROR: 'errorNetwork',
  UNKNOWN_ERROR: 'errorUnknown',
  PERMISSION_DENIED: 'errorPermissionDenied',
  EXTENSION_ERROR: 'errorExtension',
};

export const ResponseViewer: React.FC<ResponseViewerProps> = ({ response, isLoading }) => {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>('body');
  const [viewMode, setViewMode] = useState<ViewMode>('tree');
  const [isNavigating, setIsNavigating] = useState(false);
  const resolvedTheme = useResolvedTheme();
  const isDark = resolvedTheme === 'dark';

  // Get translated error message based on error code
  const getErrorMessage = useCallback(
    (error: { code: string; message: string }) => {
      const key = ERROR_MESSAGE_KEYS[error.code];
      if (!key) return error.message;

      // Extract parameters from original message for interpolation
      let translatedMessage = t(`tool.apiTester.${key}`);

      // Handle timeout message with ms parameter
      if (error.code === 'TIMEOUT') {
        const msMatch = error.message.match(/(\d+)ms/);
        if (msMatch) {
          translatedMessage = translatedMessage.replace('{ms}', msMatch[1]);
        }
      }

      // Handle permission denied with origin parameter
      if (error.code === 'PERMISSION_DENIED') {
        const originMatch = error.message.match(/for (\S+)\.(?:\s|$)/);
        if (originMatch) {
          translatedMessage = translatedMessage.replace('{origin}', originMatch[1]);
        }
      }

      return translatedMessage;
    },
    [t]
  );

  // Parse response body
  const parsedBody = useMemo(() => {
    if (!response?.body) return null;
    const contentType = response.headers?.['content-type'];
    return parseResponseBody(response.body, contentType);
  }, [response]);

  // The visible tab. JSON is always copied formatted, files as Base64.
  const textToCopy = useMemo(() => {
    if (activeTab === 'headers') {
      return Object.entries(response?.headers || {})
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');
    }
    if (!parsedBody) return '';
    if (parsedBody.type === 'image' || parsedBody.type === 'binary') {
      return response?.body?.data || '';
    }
    return parsedBody.data;
  }, [activeTab, parsedBody, response]);

  const handleDownload = (data: BlobPart, filename: string, mimeType: string) => {
    const blob = new Blob([data], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Navigate to JSON Viewer with data
  const handleOpenInJsonViewer = useCallback(() => {
    if (!parsedBody || parsedBody.type !== 'json' || isNavigating) return;
    
    setIsNavigating(true);
    
    try {
      const shareState = {
        input: parsedBody.data,
        indent: 2,
        sortKeys: false,
        viewMode: 'tree',
        expandLevel: 5,
      };
      
      // Use React Router state instead of URL parameter for faster navigation
      // Include locale in path to prevent redirect that would lose state
      const targetPath = buildLocalePath(locale, '/json');
      navigate(targetPath, { state: shareState });
    } catch (error) {
      console.error('Failed to navigate to JSON Viewer:', error);
      setIsNavigating(false);
    }
  }, [parsedBody, navigate, isNavigating, locale]);

  // Navigate to YAML Converter with data
  const handleOpenInYamlConverter = useCallback(() => {
    if (!parsedBody || parsedBody.type !== 'yaml' || isNavigating) return;
    
    setIsNavigating(true);
    
    try {
      const shareState = {
        source: parsedBody.data,
        direction: 'yaml2json' as const,
        indent: 2,
      };
      
      // Use React Router state instead of URL parameter for faster navigation
      // Include locale in path to prevent redirect that would lose state
      const targetPath = buildLocalePath(locale, '/yaml');
      navigate(targetPath, { state: shareState });
    } catch (error) {
      console.error('Failed to navigate to YAML Converter:', error);
      setIsNavigating(false);
    }
  }, [parsedBody, navigate, isNavigating, locale]);

  // Calculate body size
  const bodySize = useMemo(() => {
    const body = response?.body;
    if (!body?.data) return 0;
    return body.kind === 'base64'
      ? Math.ceil((body.data.length * 3) / 4) // Approximate decoded size
      : new Blob([body.data]).size;
  }, [response]);

  if (isLoading) {
    return (
      <Spinner label={t('tool.apiTester.sendingRequest')} className="h-64" />
    );
  }

  if (!response) {
    return (
      <EmptyState icon={Send} className="h-64">
        {t('tool.apiTester.sendRequestToSee')}
      </EmptyState>
    );
  }

  // Network/CORS error (not HTTP error)
  if (response.error && !response.status) {
    return (
      <div className="space-y-2 p-4">
        <ErrorBanner
          message={getErrorMessage(response.error)}
          details={response.error.code}
          technicalDetails={response.error.details}
        />
        {response.timingMs !== undefined && (
          <p className="text-sm text-muted">{response.timingMs}ms</p>
        )}
      </div>
    );
  }

  // HTTP response (including 4xx, 5xx errors)
  return (
    <div className="flex flex-col h-full">
      {/* Status bar */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-4 px-4 py-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
        {/* Status code */}
        <div className={cn('font-semibold', getStatusColor(response.status))}>
          {response.status} {getStatusText(response.status, response.statusText)}
        </div>

        {/* Timing */}
        {response.timingMs !== undefined && (
          <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
            <Clock className="w-4 h-4" />
            <span>{response.timingMs}ms</span>
          </div>
        )}

        {/* Size */}
        {bodySize > 0 && (
          <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
            <Database className="w-4 h-4" />
            <span>{formatBytes(bodySize)}</span>
          </div>
        )}

        {/* Content-Type */}
        {response.headers?.['content-type'] && (
          <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
            <FileType className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-[120px] sm:max-w-xs">
              {response.headers['content-type'].split(';')[0]}
            </span>
          </div>
        )}

        {/* Method badge */}
        {response.method && (
          <div className="ml-auto text-xs px-2 py-0.5 rounded-sm bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
            {t('tool.apiTester.viaMethod').replace('{method}', response.method)}
          </div>
        )}
      </div>

      {/* Tabs */}
      <Tabs
        label={t('tool.apiTester.response')}
        tabs={[
          { value: 'body', label: t('tool.apiTester.responseBody') },
          {
            value: 'headers',
            label: t('tool.apiTester.responseHeaders'),
            count: Object.keys(response.headers || {}).length,
          },
        ]}
        value={activeTab}
        onChange={setActiveTab}
        className="min-h-0 flex-1"
        panelClassName="flex-1 overflow-auto"
        actions={
          <div className="ml-auto flex flex-wrap items-center gap-2 px-2 py-1">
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
                <Button
                  size="sm"
                  icon={FileJson}
                  isLoading={isNavigating}
                  onClick={handleOpenInJsonViewer}
                >
                  {t('tool.apiTester.openInJsonViewer')}
                </Button>
              </>
            )}
            {activeTab === 'body' && parsedBody?.type === 'yaml' && (
              <Button
                size="sm"
                icon={FileCode2}
                isLoading={isNavigating}
                onClick={handleOpenInYamlConverter}
              >
                {t('tool.apiTester.openInYamlConverter')}
              </Button>
            )}
            <CopyButton value={textToCopy} size="sm" />
          </div>
        }
      >
        {activeTab === 'body' && (
          <div className="p-4">
            {parsedBody?.type === 'json' && (
              <>
                {viewMode === 'tree' && (
                  <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg py-4">
                    <JsonTreeView
                      text={parsedBody.data}
                      expandLevel={Infinity}
                      isDark={isDark}
                      // On a wide screen as high as the panel, so that only one of them scrolls
                      className="max-h-[70dvh] px-4 lg:max-h-[max(15rem,50dvh-10rem)]"
                    />
                  </div>
                )}
                {viewMode === 'pretty' && (
                  <div className="w-full overflow-hidden">
                    <CodeMirror
                      value={parsedBody.data}
                      height="auto"
                      maxHeight="600px"
                      extensions={[]}
                      theme={isDark ? oneDark : undefined}
                      editable={false}
                      basicSetup={{ lineNumbers: true, foldGutter: true }}
                      className="w-full [&_.cm-editor]:max-w-full! [&_.cm-scroller]:overflow-x-auto!"
                    />
                  </div>
                )}
                {viewMode === 'raw' && (
                  <pre className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg text-sm font-mono text-gray-800 dark:text-gray-200 overflow-auto whitespace-pre-wrap break-all">
                    {response.body?.data}
                  </pre>
                )}
              </>
            )}

            {parsedBody?.type === 'yaml' && (
              <div className="w-full overflow-hidden">
                <CodeMirror
                  value={parsedBody.data}
                  height="auto"
                  maxHeight="600px"
                  extensions={[]}
                  theme={isDark ? oneDark : undefined}
                  editable={false}
                  basicSetup={{ lineNumbers: true, foldGutter: true }}
                  className="w-full [&_.cm-editor]:max-w-full! [&_.cm-scroller]:overflow-x-auto!"
                />
              </div>
            )}

            {parsedBody?.type === 'text' && (
              <pre className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg text-sm font-mono text-gray-800 dark:text-gray-200 overflow-auto whitespace-pre-wrap break-all">
                {parsedBody.data}
              </pre>
            )}

            {parsedBody?.type === 'image' && (
              <div className="flex justify-center p-4">
                <img
                  src={parsedBody.data}
                  alt={t('tool.apiTester.response')}
                  className="max-w-full max-h-96 rounded-lg shadow-sm"
                />
              </div>
            )}

            {parsedBody?.type === 'binary' && (
              <div className="flex flex-col items-center gap-4 p-8">
                <div className="text-muted">
                  {t('tool.apiTester.binaryResponse')} ({formatBytes(bodySize)})
                </div>
                <Button
                  icon={Download}
                  onClick={() =>
                    handleDownload(
                      base64ToBytes(response.body?.data || ''),
                      'response.bin',
                      response.headers?.['content-type'] || 'application/octet-stream'
                    )
                  }
                >
                  {t('tool.apiTester.downloadBinary')}
                </Button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'headers' && (
          <div className="p-4">
            <table className="w-full text-sm">
              <tbody>
                {Object.entries(response.headers || {}).map(([key, value]) => (
                  <tr key={key} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-2 pr-4 font-mono text-gray-600 dark:text-gray-400 whitespace-nowrap">
                      {key}
                    </td>
                    <td className="py-2 font-mono text-gray-900 dark:text-gray-100 break-all">
                      {value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tabs>
    </div>
  );
};

export default ResponseViewer;
