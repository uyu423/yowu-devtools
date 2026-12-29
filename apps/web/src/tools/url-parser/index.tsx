 
import React, { useMemo } from 'react';
import type { ToolModule } from '@/tools/types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Panel } from '@/components/common/Panel';
import { Badge } from '@/components/ui/Badge';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToolState } from '@/hooks/useToolState';
import { useShareModal } from '@/hooks/useShareModal';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useI18n } from '@/hooks/useI18nHooks';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { formatNumber } from '@/lib/format';

interface QueryStringToolState {
  input: string;
  showDecoded: boolean;
  showRaw: boolean;
}

const DEFAULT_STATE: QueryStringToolState = {
  input: '',
  showDecoded: true,
  showRaw: false,
};

interface ParsedParam {
  key: string;
  rawValue: string;
  decodedValue: string;
  isEncoded: boolean;
}

interface UrlInfo {
  protocol: string | null;
  host: string | null;
  path: string | null;
  fragment: string | null;
}

interface ParseResult {
  params: ParsedParam[];
  queryString: string;
  urlInfo: UrlInfo | null;
  error: string | null;
}

/** Parts of a URL with the key of the message after copying */
const URL_PARTS = [
  ['protocol', 'copiedProtocol'],
  ['host', 'copiedHost'],
  ['path', 'copiedPath'],
  ['fragment', 'copiedFragment'],
] as const;

/** Query strings write a space as + (WHATWG URL, form-urlencoded parsing) */
const decodeComponent = (text: string): string => {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
};

const QueryStringTool: React.FC = () => {
  const { t, locale } = useI18n();
  const { state, updateState, resetState, copyShareLink, shareViaWebShare, getShareStateInfo } =
    useToolState<QueryStringToolState>('url-parser', DEFAULT_STATE);

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.urlParser.title'),
  });

  const debouncedInput = useDebouncedValue(state.input, 300);

  const { params, queryString, urlInfo, error } = useMemo<ParseResult>(() => {
    if (!debouncedInput.trim()) {
      return { params: [], queryString: '', urlInfo: null, error: null };
    }

    try {
      const input = debouncedInput.trim();
      let urlInfo: UrlInfo | null = null;
      let queryString = '';
      let fragment: string | null = null;

      // Extract fragment (#) part
      let inputWithoutFragment = input;
      if (input.includes('#')) {
        const hashIndex = input.indexOf('#');
        fragment = input.substring(hashIndex + 1);
        inputWithoutFragment = input.substring(0, hashIndex);
      }

      // Check if input looks like a full URL
      const isFullUrl =
        inputWithoutFragment.match(/^https?:\/\//i) ||
        (inputWithoutFragment.match(/^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]*\.[a-zA-Z]{2,}/) &&
          !inputWithoutFragment.startsWith('?'));

      if (isFullUrl) {
        try {
          let urlToParse = inputWithoutFragment;
          if (!urlToParse.match(/^https?:\/\//i)) {
            urlToParse = `https://${urlToParse}`;
          }

          const url = new URL(urlToParse);
          urlInfo = {
            protocol: url.protocol.replace(':', ''),
            host: url.host,
            path: url.pathname,
            fragment,
          };
          queryString = url.search.substring(1);
        } catch {
          if (inputWithoutFragment.includes('?')) {
            const urlParts = inputWithoutFragment.split('?');
            queryString = urlParts.slice(1).join('?');
            const firstPart = urlParts[0];
            if (firstPart.match(/^https?:\/\//i)) {
              try {
                const url = new URL(firstPart);
                urlInfo = {
                  protocol: url.protocol.replace(':', ''),
                  host: url.host,
                  path: url.pathname,
                  fragment,
                };
              } catch { /* ignore */ }
            }
          }
        }
      } else {
        if (inputWithoutFragment.startsWith('?')) {
          queryString = inputWithoutFragment.substring(1);
        } else if (inputWithoutFragment.includes('?')) {
          const parts = inputWithoutFragment.split('?');
          queryString = parts.slice(1).join('?');
        } else {
          queryString = inputWithoutFragment;
        }
      }

      if (queryString.startsWith('&')) {
        queryString = queryString.substring(1);
      }

      if (!queryString && !urlInfo) {
        return {
          params: [],
          queryString: '',
          urlInfo: null,
          error: t('tool.urlParser.noQueryStringFound'),
        };
      }

      const params: ParsedParam[] = [];
      const pairs = queryString.split('&');

      for (const pair of pairs) {
        if (!pair) continue;

        const equalIndex = pair.indexOf('=');
        let key: string;
        let rawValue: string;

        if (equalIndex === -1) {
          key = pair;
          rawValue = '';
        } else {
          key = pair.substring(0, equalIndex);
          rawValue = pair.substring(equalIndex + 1);
        }

        const decodedKey = decodeComponent(key);
        const decodedValue = decodeComponent(rawValue);

        const isEncoded = rawValue !== decodedValue || rawValue.includes('%');

        params.push({
          key: decodedKey,
          rawValue,
          decodedValue,
          isEncoded,
        });
      }

      return {
        params,
        queryString,
        urlInfo,
        error: params.length === 0 && !urlInfo ? t('tool.urlParser.noParametersFound') : null,
      };
    } catch (error) {
      return {
        params: [],
        queryString: '',
        urlInfo: null,
        error: (error as Error).message,
      };
    }
  }, [debouncedInput, t]);

  const copyLabel = (name: string) =>
    t('common.copyItem').replace('{name}', () => name);
  const orEmpty = (value: string) =>
    value || (
      <span className="font-sans text-muted">{t('tool.urlParser.empty')}</span>
    );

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

        {!error && urlInfo && (
          <Panel
            title={t('tool.urlParser.urlInformation')}
            contentClassName="divide-y divide-line overflow-y-auto px-3"
          >
            {URL_PARTS.map(([part, message]) => {
              const value = urlInfo[part];
              if (!value) return null;
              const name = t(`tool.urlParser.${part}`);
              return (
                <div key={part} className="flex items-center gap-2 py-1">
                  <span className="w-20 shrink-0 font-medium text-muted">
                    {name}:
                  </span>
                  <span
                    translate="no"
                    className="min-w-0 flex-1 font-mono break-all"
                  >
                    {value}
                  </span>
                  <CopyButton
                    size="sm"
                    value={value}
                    label={copyLabel(name)}
                    message={t(`tool.urlParser.${message}`)}
                  />
                </div>
              );
            })}
          </Panel>
        )}

        {!error && params.length > 0 && (
          <Panel
            title={`${t('tool.urlParser.parameters')} (${formatNumber(params.length, locale)})`}
            contentClassName="overflow-auto"
            actions={
              <CopyButton
                size="sm"
                className="pointer-coarse:size-11"
                value={queryString}
                label={t('tool.urlParser.copyQueryString')}
                message={t('tool.urlParser.copiedQueryString')}
              />
            }
          >
            <table className="w-full text-left">
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th className="px-3 py-1.5 font-medium">
                    {t('tool.urlParser.key')}
                  </th>
                  <th className="px-3 py-1.5 font-medium">
                    {t('tool.urlParser.value')}
                  </th>
                  <th className="w-11 px-3 py-1.5">
                    <span className="sr-only">{t('tool.urlParser.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {params.map((param, index) => (
                  <tr key={`${param.key}-${index}`}>
                    <td
                      translate="no"
                      className="min-w-20 px-3 py-1.5 font-mono break-all"
                    >
                      {orEmpty(param.key)}
                    </td>
                    <td className="min-w-28 px-3 py-1.5">
                      {state.showDecoded && (
                        <div translate="no" className="font-mono break-all">
                          {orEmpty(param.decodedValue)}
                        </div>
                      )}
                      {state.showRaw && (
                        <div className="font-mono text-xs break-all text-muted">
                          {t('tool.urlParser.raw')}: {orEmpty(param.rawValue)}
                        </div>
                      )}
                      {param.isEncoded && (
                        <Badge tone="info">{t('tool.urlParser.encoded')}</Badge>
                      )}
                    </td>
                    <td className="px-1.5 py-1 text-right">
                      <CopyButton
                        size="sm"
                        value={state.showDecoded ? param.decodedValue : param.rawValue}
                        label={copyLabel(param.key || t('tool.urlParser.value'))}
                        message={t('tool.urlParser.copiedParameter').replace(
                          '{key}',
                          () => param.key
                        )}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
};

export const urlParserTool: ToolModule<QueryStringToolState> = {
  defaultState: DEFAULT_STATE,
  Component: QueryStringTool,
};
