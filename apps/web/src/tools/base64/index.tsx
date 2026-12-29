/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import type { ToolModule } from '@/tools/types';
import { RefreshCw } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Notice } from '@/components/common/Notice';
import { ResultPanel } from '@/components/common/ResultPanel';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToolSetup } from '@/hooks/useToolSetup';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';

interface Base64State {
  input: string;
  mode: 'encode' | 'decode';
  urlSafe: boolean;
}

const DEFAULT_STATE: Base64State = {
  input: '',
  mode: 'encode',
  urlSafe: false,
};

const Base64Tool: React.FC = () => {
  const {
    state,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<Base64State>('base64', 'base64', DEFAULT_STATE);

  const debouncedInput = useDebouncedValue(state.input, 300);

  const conversion = React.useMemo(() => {
    if (!debouncedInput) {
      return { result: '', error: null as string | null, lossy: false };
    }
    try {
      if (state.mode === 'encode') {
        let encoded = encodeBase64(debouncedInput);
        if (state.urlSafe) encoded = toUrlSafe(encoded);
        return { result: encoded, error: null, lossy: false };
      }
      const source = state.urlSafe ? fromUrlSafe(debouncedInput) : debouncedInput;
      return { ...decodeBase64(source), error: null };
    } catch (error) {
      return { result: '', error: (error as Error).message, lossy: false };
    }
  }, [debouncedInput, state.mode, state.urlSafe]);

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
            <Button
              icon={RefreshCw}
              onClick={handleSwap}
              disabled={!conversion.result}
            >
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
};

function encodeBase64(value: string) {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(value);
  // Use chunking for large data to avoid "Maximum call stack size exceeded" error
  const chunkSize = 8192;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.slice(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function decodeBase64(value: string) {
  const binary = atob(value);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  try {
    return { result: new TextDecoder('utf-8', { fatal: true }).decode(bytes), lossy: false };
  } catch {
    // Not UTF-8: bytes that cannot be read become U+FFFD
    return { result: new TextDecoder().decode(bytes), lossy: true };
  }
}

function toUrlSafe(value: string) {
  return value.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromUrlSafe(value: string) {
  // Whitespace must not count towards the length that decides the padding
  let normalized = value.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  while (normalized.length % 4 !== 0) {
    normalized += '=';
  }
  return normalized;
}

export const base64Tool: ToolModule<Base64State> = {
  defaultState: DEFAULT_STATE,
  Component: Base64Tool,
};
