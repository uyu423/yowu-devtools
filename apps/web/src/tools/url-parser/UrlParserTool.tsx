import { useMemo } from 'react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToolState } from '@/hooks/useToolState';
import { useShareModal } from '@/hooks/useShareModal';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useI18n } from '@/hooks/useI18nHooks';
import { ParamsPanel } from './components/ParamsPanel';
import { UrlInfoPanel } from './components/UrlInfoPanel';
import { parseQuery } from './parse';
import { DEFAULT_STATE, type QueryStringToolState } from './state';

export function UrlParserTool() {
  const { t } = useI18n();
  const { state, updateState, resetState, copyShareLink, shareViaWebShare, getShareStateInfo } =
    useToolState<QueryStringToolState>('url-parser', DEFAULT_STATE);

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.urlParser.title'),
  });

  const debouncedInput = useDebouncedValue(state.input, 300);

  const { params, queryString, urlInfo, problem } = useMemo(
    () => parseQuery(debouncedInput),
    [debouncedInput]
  );
  const error = problem && t(`tool.urlParser.${problem}`);

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.urlParser.title')}
        description={t('tool.urlParser.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        <EditorPanel
          title={t('tool.urlParser.urlOrQueryString')}
          value={state.input}
          onChange={(val) => updateState({ input: val })}
          placeholder={t('tool.urlParser.inputPlaceholder')}
          status={error ? 'error' : 'default'}
          resizable
          minHeight={120}
          maxHeight={500}
          heightStorageKey="url-parser:ui:input-height"
        />

        <ActionBar>
          <CheckboxWithLabel
            label={t('tool.urlParser.showDecodedValues')}
            help={t('tool.urlParser.showDecodedTooltip')}
            checked={state.showDecoded}
            onChange={(showDecoded) => updateState({ showDecoded })}
          />
          <CheckboxWithLabel
            label={t('tool.urlParser.showRawValues')}
            help={t('tool.urlParser.showRawTooltip')}
            checked={state.showRaw}
            onChange={(showRaw) => updateState({ showRaw })}
          />
        </ActionBar>
      </div>

      {/* Scrolls inside, so that a long query string does not move the ad below */}
      <div className="mt-4 flex h-80 flex-col gap-4 overflow-y-auto *:shrink-0 lg:h-[max(16rem,32dvh)] lg:flex-row lg:items-start lg:*:max-h-full lg:*:flex-1">
        {!error && !urlInfo && params.length === 0 && (
          <EmptyState className="h-full">{t('tool.urlParser.emptyState')}</EmptyState>
        )}

        {error && (
          <ErrorBanner message={t('tool.urlParser.parsingFailed')} details={error} />
        )}

        {!error && urlInfo && <UrlInfoPanel urlInfo={urlInfo} />}

        {!error && params.length > 0 && (
          <ParamsPanel
            params={params}
            queryString={queryString}
            showDecoded={state.showDecoded}
            showRaw={state.showRaw}
          />
        )}
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
}
