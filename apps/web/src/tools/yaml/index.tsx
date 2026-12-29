/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import type { ToolModule } from '@/tools/types';
import { ArrowRightLeft } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { ResultPanel } from '@/components/common/ResultPanel';
import { getMimeType } from '@/lib/fileUtils';
import { Button } from '@/components/ui/Button';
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

const MAX_FILE_SIZE = 50 * 1024 * 1024;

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

  const isFromYaml = state.direction === 'yaml2json';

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

      <div className="flex flex-col gap-4 xl:h-[max(30rem,60dvh)] xl:flex-row">
        <div className="flex min-w-0 flex-col gap-4 xl:min-h-0 xl:flex-1">
          <EditorPanel
            title={t(isFromYaml ? 'tool.yaml.yamlInput' : 'tool.yaml.jsonInput')}
            value={state.source}
            onChange={(source) => updateState({ source })}
            mode={isFromYaml ? 'yaml' : 'json'}
            file={{
              onLoad: (source) => updateState({ source }),
              accept: isFromYaml
                ? '.yaml,.yml,text/yaml'
                : '.json,application/json',
              maxSize: MAX_FILE_SIZE,
            }}
            className="h-48 xl:h-auto xl:min-h-0 xl:flex-1"
            status={conversion.error ? 'error' : 'default'}
          />
          <ActionBar
            actions={
              <Button
                icon={ArrowRightLeft}
                onClick={handleSwap}
                disabled={
                  !!conversion.error || !conversion.output || isProcessing
                }
              >
                {t('tool.yaml.switchDirection')}
              </Button>
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              <OptionLabel tooltip={t('tool.yaml.indentTooltip')}>
                {t('common.indent')}
              </OptionLabel>
              <Select
                label={t('common.indent')}
                size="md"
                value={String(state.indent) as '2' | '4'}
                onChange={(val) => updateState({ indent: Number(val) as 2 | 4 })}
                options={[
                  { value: '2', label: t('common.spaces2') },
                  { value: '4', label: t('common.spaces4') },
                ]}
              />
            </div>
          </ActionBar>
        </div>

        {/* One height with and without an error, so that the ad below stays */}
        <div className="flex h-56 min-w-0 flex-col gap-3 overflow-y-auto xl:h-auto xl:min-h-0 xl:flex-1">
          {!isProcessing && conversion.error && (
            <ErrorBanner
              className="shrink-0"
              message={t('tool.yaml.conversionFailed')}
              details={conversion.error}
            />
          )}
          {isProcessing ? (
            <Spinner
              label={t('tool.yaml.convertingLargeFile')}
              className="flex-1 rounded-lg border border-line bg-surface p-4"
            />
          ) : (
            <ResultPanel
              title={t(
                isFromYaml ? 'tool.yaml.jsonOutput' : 'tool.yaml.yamlOutput'
              )}
              value={conversion.output}
              mode={isFromYaml ? 'json' : 'yaml'}
              copyMessage={t('tool.yaml.copiedOutput')}
              download={{
                fileName: isFromYaml ? 'output.json' : 'output.yaml',
                mimeType: getMimeType(isFromYaml ? 'json' : 'yaml'),
              }}
              disabled={!!conversion.error}
              className="min-h-24 flex-1"
            />
          )}
        </div>
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
};

export const yamlTool: ToolModule<YamlToolState> = {
  defaultState: DEFAULT_STATE,
  Component: YamlTool,
};
