import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActionBar } from '@/components/common/ActionBar';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useI18n } from '@/hooks/useI18nHooks';
import { useToolSetup } from '@/hooks/useToolSetup';
import { storeForApiTester } from '@/lib/curl/convertToApiTester';
import { parseCurl } from '@/lib/curl/parseCurl';
import type { CurlParseResult } from '@/lib/curl/types';
import { buildLocalePath } from '@/lib/i18nUtils';
import { RequestDetails } from './components/RequestDetails';
import { RequestSummary } from './components/RequestSummary';
import { DEFAULT_STATE, TOOL_OPTIONS } from './state';

function parse(input: string): { result?: CurlParseResult; error?: string } {
  if (!input.trim()) return {};
  try {
    return { result: parseCurl(input) };
  } catch (error) {
    return { error: String(error instanceof Error ? error.message : error) };
  }
}

export function CurlParserTool() {
  const { locale } = useI18n();
  const navigate = useNavigate();
  const { state, updateState, resetState, t, handleShare, shareModalProps } =
    useToolSetup('curl-parser', 'curl', DEFAULT_STATE, TOOL_OPTIONS);
  const { input, displayOptions } = state;

  const debouncedInput = useDebouncedValue(input, 300);
  const { result, error } = useMemo(
    () => parse(debouncedInput),
    [debouncedInput]
  );

  const openInApiTester = (parsed: CurlParseResult) => {
    storeForApiTester(parsed);
    navigate(buildLocalePath(locale, '/api-tester'));
  };

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col p-4 md:p-6">
      <ToolHeader
        title={t('tool.curl.title')}
        description={t('tool.curl.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        <EditorPanel
          title={t('tool.curl.pasteHint')}
          value={input}
          onChange={(value) => updateState({ input: value })}
          placeholder={t('tool.curl.placeholder')}
          status={error ? 'error' : 'default'}
          resizable
          minHeight={120}
          maxHeight={500}
          heightStorageKey="curl-parser:ui:input-height"
        />

        <ActionBar>
          <CheckboxWithLabel
            label={t('tool.curl.urlDecodeInDisplay')}
            help={t('tool.curl.urlDecodeTooltip')}
            checked={displayOptions.urlDecodeInDisplay}
            onChange={(urlDecodeInDisplay) =>
              updateState({
                displayOptions: { ...displayOptions, urlDecodeInDisplay },
              })
            }
          />
        </ActionBar>

        {/* One height for all states, so that the ad below stays */}
        <div className="h-44 overflow-y-auto">
          {error && (
            <ErrorBanner message={t('tool.curl.parseFailed')} details={error} />
          )}
          {result && (
            <RequestSummary
              request={result.request}
              isDecoded={displayOptions.urlDecodeInDisplay}
              actions={
                <Button size="sm" onClick={() => openInApiTester(result)}>
                  {t('tool.curl.openInApiTester')}
                </Button>
              }
            />
          )}
          {!result && !error && (
            <EmptyState className="h-full">
              {t('tool.curl.emptyState')}
            </EmptyState>
          )}
        </div>
      </div>

      <GoogleAdsenseBlock />

      {result && <RequestDetails result={result} />}
    </div>
  );
}
