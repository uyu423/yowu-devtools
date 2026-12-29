/* eslint-disable react-refresh/only-export-components */
/**
 * cURL Parser Tool
 *
 * Parse and visualize cURL commands.
 * Redesigned to match URL Parser style.
 */

import React, { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe } from 'lucide-react';
import type { ToolModule } from '@/tools/types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToolState } from '@/hooks/useToolState';
import { useI18n } from '@/hooks/useI18nHooks';
import { useShareModal } from '@/hooks/useShareModal';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { parseCurl } from '@/lib/curl/parseCurl';
import { removeCurlSecrets } from '@/lib/curl/removeCurlSecrets';
import { storeForApiTester } from '@/lib/curl/convertToApiTester';
import { buildLocalePath } from '@/lib/i18nUtils';
import { removeSecrets } from '@/lib/secrets';
import type { CurlParseResult } from '@/lib/curl/types';
import type { CurlParserState } from './types';
import { DEFAULT_STATE } from './types';
import {
  RequestSummary,
  QueryParamsView,
  HeadersView,
  CookiesView,
  BodyView,
  OptionsView,
  WarningsView,
} from './components';

const removeSharedSecrets = (shared: Partial<CurlParserState>) =>
  removeSecrets((filter) => ({
    ...shared,
    input: removeCurlSecrets(shared.input ?? '', filter),
  }));

const CurlParserTool: React.FC = () => {
  const { t, locale } = useI18n();
  const navigate = useNavigate();

  const { state, updateState, resetState, copyShareLink, shareViaWebShare, getShareStateInfo } =
    useToolState<CurlParserState>('curl-parser', DEFAULT_STATE, {
      shareStateFilter: ({ input, displayOptions }) => ({
        input,
        displayOptions,
      }),
      removeSecrets: removeSharedSecrets,
    });

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.curl.title'),
  });

  // Debounce input for auto-parsing
  const debouncedInput = useDebouncedValue(state.input, 300);

  // Auto-parse cURL command with useMemo
  const parseResult = useMemo<{ result: CurlParseResult | null; error: string | null }>(() => {
    if (!debouncedInput.trim()) {
      return { result: null, error: null };
    }

    try {
      const result = parseCurl(debouncedInput);
      return { result, error: null };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : t('tool.curl.parseFailed'),
      };
    }
  }, [debouncedInput, t]);

  const handleReset = useCallback(() => {
    resetState();
  }, [resetState]);

  const handleOpenInApiTester = useCallback(() => {
    if (!parseResult.result) return;

    // Store parse result for API Tester
    storeForApiTester(parseResult.result);

    // Navigate to API Tester with locale prefix preserved
    const apiTesterPath = buildLocalePath(locale, '/api-tester');
    navigate(apiTesterPath);
  }, [parseResult.result, locale, navigate]);

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.curl.title')}
        description={t('tool.curl.description')}
        onReset={handleReset}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-6">
        {/* Input area */}
        <EditorPanel
          title={t('tool.curl.pasteHint')}
          value={state.input}
          onChange={(val) => updateState({ input: val })}
          placeholder={t('tool.curl.placeholder')}
          status={parseResult.error ? 'error' : 'default'}
          resizable
          minHeight={120}
          maxHeight={500}
          heightStorageKey="curl-parser:ui:input-height"
        />

        {/* Display Options */}
        <ActionBar
          // As high as with the button
          className="min-h-16"
          actions={
            parseResult.result && (
              <Button icon={Globe} onClick={handleOpenInApiTester}>
                {t('tool.curl.openInApiTester')}
              </Button>
            )
          }
        >
          <CheckboxWithLabel
            label={t('tool.curl.urlDecodeInDisplay')}
            help={t('tool.curl.urlDecodeTooltip')}
            checked={state.displayOptions.urlDecodeInDisplay}
            onChange={(urlDecodeInDisplay) =>
              updateState({
                displayOptions: { ...state.displayOptions, urlDecodeInDisplay },
              })
            }
          />
        </ActionBar>

        {/* Error or summary. One height for all states, so that the ad below stays. */}
        <div className="h-44 overflow-y-auto">
          {parseResult.error && (
            <ErrorBanner message={t('tool.curl.parseFailed')} details={parseResult.error} />
          )}
          {parseResult.result && (
            <RequestSummary
              result={parseResult.result}
              urlDecoded={state.displayOptions.urlDecodeInDisplay}
            />
          )}
          {!parseResult.error && !parseResult.result && debouncedInput.trim() === '' && (
            <EmptyState className="h-full">{t('tool.curl.emptyState')}</EmptyState>
          )}
        </div>
      </div>

      <GoogleAdsenseBlock />

      <div className="flex-1">
        {/* Parse result - Static sections (no collapsible) */}
        {parseResult.result && (
          <div className="space-y-6">
            {/* Query Parameters */}
            {parseResult.result.request.query.length > 0 && (
              <QueryParamsView params={parseResult.result.request.query} />
            )}

            {/* Headers */}
            {parseResult.result.request.headers.length > 0 && (
              <HeadersView headers={parseResult.result.request.headers} />
            )}

            {/* Cookies */}
            {parseResult.result.request.cookies && (
              <CookiesView cookies={parseResult.result.request.cookies} />
            )}

            {/* Body */}
            {parseResult.result.request.body &&
              parseResult.result.request.body.kind !== 'none' && (
                <BodyView body={parseResult.result.request.body} />
              )}

            {/* Options */}
            <OptionsView options={parseResult.result.request.options} />

            {/* Warnings */}
            {parseResult.result.warnings.length > 0 && (
              <WarningsView warnings={parseResult.result.warnings} />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const curlParserTool: ToolModule<CurlParserState> = {
  defaultState: DEFAULT_STATE,
  Component: CurlParserTool,
};
