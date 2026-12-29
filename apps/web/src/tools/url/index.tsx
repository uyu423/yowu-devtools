/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import type { ToolModule } from '@/tools/types';
import { RefreshCw } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { ResultPanel } from '@/components/common/ResultPanel';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToolSetup } from '@/hooks/useToolSetup';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';

interface UrlToolState {
  input: string;
  mode: 'encode' | 'decode';
  plusForSpace: boolean;
}

const DEFAULT_STATE: UrlToolState = {
  input: '',
  mode: 'encode',
  plusForSpace: false,
};

const UrlTool: React.FC = () => {
  const {
    state,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<UrlToolState>('url', 'url', DEFAULT_STATE);

  const debouncedInput = useDebouncedValue(state.input, 200);

  const conversion = useMemo(() => {
    if (!debouncedInput) {
      return { result: '', error: null as string | null };
    }
    try {
      if (state.mode === 'encode') {
        const encoded = encodeURIComponent(debouncedInput);
        return {
          result: state.plusForSpace ? encoded.replace(/%20/g, '+') : encoded,
          error: null,
        };
      }
      const normalized = state.plusForSpace
        ? debouncedInput.replace(/\+/g, '%20')
        : debouncedInput;
      return {
        result: decodeURIComponent(normalized),
        error: null,
      };
    } catch (error) {
      return { result: '', error: (error as Error).message };
    }
  }, [debouncedInput, state.mode, state.plusForSpace]);

  const handleSwap = () => {
    if (!conversion.result) return;
    updateState({
      input: conversion.result,
      mode: state.mode === 'encode' ? 'decode' : 'encode',
    });
  };

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.url.title')}
        description={t('tool.url.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        <EditorPanel
          title={t('common.input')}
          value={state.input}
          onChange={(val) => updateState({ input: val })}
          placeholder={t('tool.url.inputPlaceholder')}
          status={conversion.error ? 'error' : 'default'}
          resizable
          minHeight={120}
          maxHeight={500}
          heightStorageKey="url:ui:input-height"
        />

        <ActionBar
          actions={
            <Button
              icon={RefreshCw}
              onClick={handleSwap}
              disabled={!conversion.result}
            >
              {t('tool.url.inputOutputSwap')}
            </Button>
          }
        >
          <SegmentedControl
            label={t('common.mode')}
            options={[
              { value: 'encode' as const, label: t('common.encode') },
              { value: 'decode' as const, label: t('common.decode') },
            ]}
            value={state.mode}
            onChange={(mode) => updateState({ mode })}
          />

          <CheckboxWithLabel
            label={t('tool.url.useSpacePlus')}
            help={t('tool.url.useSpacePlusTooltip')}
            checked={state.plusForSpace}
            onChange={(plusForSpace) => updateState({ plusForSpace })}
          />
        </ActionBar>

        {/* One height with and without an error, so that the ad below stays */}
        <div className="flex h-44 flex-col gap-3 overflow-y-auto lg:h-58">
          {conversion.error && (
            <ErrorBanner
              className="shrink-0"
              message={t(
                state.mode === 'encode'
                  ? 'tool.url.encodingFailed'
                  : 'tool.url.decodingFailed'
              )}
              details={conversion.error}
            />
          )}
          <ResultPanel
            title={t('common.result')}
            value={conversion.result}
            copyMessage={t('common.copiedResult')}
            placeholder={t('tool.url.resultPlaceholder')}
            className="min-h-24 flex-1"
          />
        </div>
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
};

export const urlTool: ToolModule<UrlToolState> = {
  defaultState: DEFAULT_STATE,
  Component: UrlTool,
};
