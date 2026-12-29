/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import type { ToolModule } from '@/tools/types';
import { ArrowRightLeft } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { FileInput } from '@/components/common/FileInput';
import { FileDownload } from '@/components/common/FileDownload';
import { ResultPanel } from '@/components/common/ResultPanel';
import { getMimeType } from '@/lib/fileUtils';
import { IconButton } from '@/components/ui/IconButton';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { useToolSetup } from '@/hooks/useToolSetup';
import { describeWorkerError, useWebWorker, shouldUseWorkerForText } from '@/hooks/useWebWorker';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { convert, describeError, type YamlConversion } from './convert';

// Vite bundles a worker only when `new Worker(new URL(...))` is written in one piece.
// With the URL in a constant, the build ships the TypeScript source, which cannot run.
const createYamlWorker = () =>
  new Worker(new URL('../../workers/yaml-converter.worker.ts', import.meta.url), {
    type: 'module',
  });

interface YamlToolState {
  source: string;
  direction: 'yaml2json' | 'json2yaml';
  indent: 2 | 4;
}

const DEFAULT_STATE: YamlToolState = {
  source: '',
  direction: 'yaml2json',
  indent: 2,
};

const YamlTool: React.FC = () => {
  const {
    state,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<YamlToolState>('yaml', 'yaml', DEFAULT_STATE);

  // Worker 사용 여부 결정
  const shouldUseWorker = React.useMemo(
    () => shouldUseWorkerForText(state.source, 500_000, 10_000),
    [state.source]
  );

  const workerRequest = useMemo(() => {
    if (!shouldUseWorker || !state.source.trim()) {
      return null;
    }
    return {
      source: state.source,
      direction: state.direction,
      indent: state.indent,
    };
  }, [shouldUseWorker, state.source, state.direction, state.indent]);

  // Worker를 사용한 변환
  const {
    result: workerResult,
    isProcessing,
    error: workerError,
  } = useWebWorker<
    YamlConversion,
    { output?: string }
  >({
    workerUrl: createYamlWorker,
    shouldUseWorker: shouldUseWorker && !!state.source.trim(),
    request: workerRequest,
    timeout: 10_000, // 10 seconds timeout
  });
  const workerErrorText = describeWorkerError(workerError, t);

  // 메인 스레드 변환 (작은 데이터용)
  const mainThreadConversion = useMemo(() => {
    if (!state.source.trim() || shouldUseWorker) {
      return { output: '', error: null as string | null };
    }
    try {
      return {
        output: convert({
          source: state.source,
          direction: state.direction,
          indent: state.indent,
        }),
        error: null,
      };
    } catch (error) {
      return { output: '', error: describeError(error) };
    }
  }, [state.source, state.direction, state.indent, shouldUseWorker]);

  // 최종 변환 결과 (Worker 또는 메인 스레드)
  const conversion = React.useMemo(() => {
    if (shouldUseWorker) {
      // The hook reports failed conversions, crashes and timeouts as `error`
      return { output: workerResult?.output ?? '', error: workerErrorText };
    }
    return mainThreadConversion;
  }, [shouldUseWorker, workerResult, workerErrorText, mainThreadConversion]);

  const handleSwap = () => {
    if (conversion.error || !conversion.output) return;
    updateState({
      source: conversion.output,
      direction: state.direction === 'yaml2json' ? 'json2yaml' : 'yaml2json',
    });
  };

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-[90rem] mx-auto">
      <ToolHeader
        title={t('tool.yaml.title')}
        description={t('tool.yaml.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4 lg:h-[max(28rem,56dvh)] lg:flex-row">
        <div className="flex min-w-0 flex-col lg:min-h-0 lg:flex-1">
          <EditorPanel
            title={
              state.direction === 'yaml2json' ? t('tool.yaml.yamlInput') : t('tool.yaml.jsonInput')
            }
            value={state.source}
            onChange={(val) => updateState({ source: val })}
            mode={state.direction === 'yaml2json' ? 'yaml' : 'json'}
            className="h-36 lg:h-auto lg:min-h-0 lg:flex-1"
            status={conversion.error ? 'error' : 'default'}
          />
          <div className="mt-3">
            <FileInput
              onFileLoad={(content) => {
                updateState({ source: content });
              }}
              accept={state.direction === 'yaml2json' ? '.yaml,.yml,text/yaml' : '.json,application/json'}
              maxSize={50 * 1024 * 1024} // 50MB
              className="w-full"
            />
          </div>
        </div>
        <div className="flex-none flex items-center justify-center px-2">
          <IconButton
            icon={ArrowRightLeft}
            label={t('tool.yaml.switchDirection')}
            onClick={handleSwap}
            disabled={!!conversion.error || !conversion.output || isProcessing}
          />
        </div>
        <div className="flex min-w-0 flex-col lg:min-h-0 lg:flex-1">
          {!isProcessing && conversion.error && (
            <ErrorBanner
              className="mb-3 shrink-0"
              message={t('tool.yaml.conversionFailed')}
              details={conversion.error}
            />
          )}
          {isProcessing ? (
            <Spinner
              label={t('tool.yaml.convertingLargeFile')}
              className="h-36 rounded-lg border border-line bg-surface p-4 lg:h-auto lg:flex-1"
            />
          ) : (
            <ResultPanel
              title={state.direction === 'yaml2json' ? t('tool.yaml.jsonOutput') : t('tool.yaml.yamlOutput')}
              value={conversion.output}
              mode={state.direction === 'yaml2json' ? 'json' : 'yaml'}
              copyMessage={t('tool.yaml.copiedOutput')}
              disabled={!!conversion.error}
              className="h-36 lg:h-auto lg:min-h-0 lg:flex-1"
            />
          )}
          {/* Placeholder to match left side FileInput height */}
          <div className="mt-3 hidden h-[42px] shrink-0 lg:block" />
        </div>
      </div>

      <ActionBar
        className="mt-4"
        actions={
          <FileDownload
            content={conversion.output}
            fileName={state.direction === 'yaml2json' ? 'output.json' : 'output.yaml'}
            mimeType={state.direction === 'yaml2json' ? getMimeType('json') : getMimeType('yaml')}
            disabled={!!conversion.error}
            size="sm"
          />
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <OptionLabel tooltip={t('tool.yaml.indentTooltip')}>
            {t('common.indent')}
          </OptionLabel>
          <Select
            label={t('common.indent')}
            value={String(state.indent) as '2' | '4'}
            onChange={(val) => updateState({ indent: Number(val) as 2 | 4 })}
            options={[
              { value: '2', label: t('common.spaces2') },
              { value: '4', label: t('common.spaces4') },
            ]}
          />
        </div>
      </ActionBar>

      <GoogleAdsenseBlock />
    </div>
  );
};

export const yamlTool: ToolModule<YamlToolState> = {
  defaultState: DEFAULT_STATE,
  Component: YamlTool,
};
