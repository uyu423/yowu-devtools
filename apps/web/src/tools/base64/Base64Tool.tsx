import { useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Notice } from '@/components/common/Notice';
import { ResultPanel } from '@/components/common/ResultPanel';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToolSetup } from '@/hooks/useToolSetup';
import { convertBase64 } from './convert';
import { DEFAULT_STATE, type Base64State } from './state';

export function Base64Tool() {
  const {
    state,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<Base64State>('base64', 'base64', DEFAULT_STATE);

  const debouncedInput = useDebouncedValue(state.input, 300);

  const conversion = useMemo(
    () => convertBase64({ input: debouncedInput, mode: state.mode, urlSafe: state.urlSafe }),
    [debouncedInput, state.mode, state.urlSafe]
  );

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
        title={t('tool.base64.title')}
        description={t('tool.base64.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        <EditorPanel
          title={state.mode === 'encode' ? t('tool.base64.textInput') : t('tool.base64.base64Input')}
          value={state.input}
          onChange={(val) => updateState({ input: val })}
          placeholder={
            state.mode === 'encode'
              ? t('tool.base64.textPlaceholder')
              : t('tool.base64.base64Placeholder')
          }
          status={conversion.error ? 'error' : 'default'}
          resizable
          minHeight={120}
          maxHeight={500}
          heightStorageKey="base64:ui:input-height"
        />

        <ActionBar
          actions={
            <Button icon={RefreshCw} onClick={handleSwap} disabled={!conversion.result}>
              {t('tool.base64.inputOutputSwap')}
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
            label={t('tool.base64.urlSafe')}
            help={t('tool.base64.urlSafeTooltip')}
            checked={state.urlSafe}
            onChange={(urlSafe) => updateState({ urlSafe })}
          />
        </ActionBar>

        {/* One height with and without a message, so that the ad below stays */}
        <div className="flex h-44 flex-col gap-3 overflow-y-auto lg:h-58">
          {conversion.error && (
            <ErrorBanner
              className="shrink-0"
              message={t('tool.base64.conversionFailed')}
              details={conversion.error}
            />
          )}
          {conversion.lossy && (
            <Notice role="status" className="shrink-0">
              {t('tool.base64.notUtf8')}
            </Notice>
          )}
          <ResultPanel
            title={t('common.result')}
            value={conversion.result}
            copyMessage={t('common.copiedResult')}
            placeholder={t('tool.base64.resultPlaceholder')}
            className="min-h-24 flex-1"
          />
        </div>
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
}
