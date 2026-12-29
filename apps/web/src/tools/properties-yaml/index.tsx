/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import { ArrowRightLeft, Copy } from 'lucide-react';
import { ActionBar } from '@/components/common/ActionBar';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { FileDownload } from '@/components/common/FileDownload';
import { FileInput } from '@/components/common/FileInput';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { IssueList } from '@/components/common/IssueList';
import { ModeToggle } from '@/components/common/ModeToggle';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { Select } from '@/components/ui/Select';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToolSetup } from '@/hooks/useToolSetup';
import { describeWorkerError, useWebWorker } from '@/hooks/useWebWorker';
import { copyToClipboard } from '@/lib/clipboard';
import { getMimeType } from '@/lib/fileUtils';
import type { ToolModule } from '@/tools/types';
import type { Conversion, ConversionResult } from './convert';
import { describeProblem, listWarnings } from './messages';

const createConverterWorker = () =>
  new Worker(new URL('../../workers/properties-yaml.worker.ts', import.meta.url), {
    type: 'module',
  });

const DEFAULT_STATE: Conversion = {
  source: '',
  direction: 'properties2yaml',
  indent: 2,
  asciiOnly: false,
};

const MAX_FILE_SIZE = 2 * 1024 * 1024;

const PropertiesYamlTool: React.FC = () => {
  const { state, updateState, resetState, t, handleShare, shareModalProps } =
    useToolSetup<Conversion>('properties-yaml', 'propertiesYaml', DEFAULT_STATE);
  const isToYaml = state.direction === 'properties2yaml';

  const settledState = useDebouncedValue(state, 250);
  const request = useMemo<Conversion | null>(
    () => (settledState.source.trim() ? settledState : null),
    [settledState]
  );
  const { result, isProcessing, error } = useWebWorker<
    Conversion,
    ConversionResult
  >({
    workerUrl: createConverterWorker,
    shouldUseWorker: true,
    request,
    timeout: 30_000,
  });
  const isCurrent = settledState === state && !isProcessing;

  const output = result?.output ?? '';
  const problem = result?.problem;
  const message =
    describeWorkerError(error, t) ?? (problem && describeProblem(problem, t));
  const warnings = result?.warnings;
  const issues = useMemo(() => listWarnings(warnings ?? [], t), [warnings, t]);
  const canUseOutput = output !== '' && isCurrent;

  const handleSwap = () =>
    updateState({
      source: output,
      direction: isToYaml ? 'yaml2properties' : 'properties2yaml',
    });

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-[90rem] mx-auto">
      <ToolHeader
        title={t('tool.propertiesYaml.title')}
        description={t('tool.propertiesYaml.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <ActionBar className="mb-4 flex-wrap gap-x-6 gap-y-3 rounded-lg border dark:border-gray-700 bg-white dark:bg-gray-800 p-4 text-sm text-gray-700 dark:text-gray-300 shadow-sm">
        <ModeToggle
          className="max-w-full flex-wrap"
          options={[
            {
              value: 'properties2yaml' as const,
              label: t('tool.propertiesYaml.toYaml'),
            },
            {
              value: 'yaml2properties' as const,
              label: t('tool.propertiesYaml.toProperties'),
            },
          ]}
          value={state.direction}
          onChange={(direction) => updateState({ direction })}
        />
        {isToYaml ? (
          <div className="flex items-center gap-2">
            <span>{t('common.indent')}</span>
            <Select
              title={t('common.indent')}
              value={String(state.indent) as '2' | '4'}
              onChange={(indent) => updateState({ indent: Number(indent) as 2 | 4 })}
              options={[
                { value: '2', label: t('common.spaces2') },
                { value: '4', label: t('common.spaces4') },
              ]}
            />
          </div>
        ) : (
          <label className="flex items-center gap-2 py-1 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-500 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:ring-offset-0 cursor-pointer"
              checked={state.asciiOnly}
              onChange={(event) => updateState({ asciiOnly: event.target.checked })}
            />
            <OptionLabel tooltip={t('tool.propertiesYaml.asciiOnlyTooltip')}>
              {t('tool.propertiesYaml.asciiOnly')}
            </OptionLabel>
          </label>
        )}
      </ActionBar>

      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <EditorPanel
            title={
              isToYaml
                ? t('tool.propertiesYaml.propertiesInput')
                : t('tool.propertiesYaml.yamlInput')
            }
            value={state.source}
            onChange={(source) => updateState({ source })}
            placeholder={
              isToYaml
                ? t('tool.propertiesYaml.propertiesPlaceholder')
                : t('tool.propertiesYaml.yamlPlaceholder')
            }
            mode={isToYaml ? 'text' : 'yaml'}
            className="h-64 lg:h-[28rem]"
            status={message ? 'error' : 'default'}
          />
          <FileInput
            onFileLoad={(source) => updateState({ source })}
            accept={isToYaml ? '.properties,.txt' : '.yaml,.yml'}
            maxSize={MAX_FILE_SIZE}
            className="w-full"
          />
        </div>

        <div className="flex-none flex items-center justify-center lg:h-[28rem]">
          <button
            type="button"
            onClick={handleSwap}
            disabled={!canUseOutput}
            className="p-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title={t('tool.propertiesYaml.swap')}
          >
            <ArrowRightLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
          </button>
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <div className="flex h-64 lg:h-[28rem] flex-col overflow-hidden rounded-md border shadow-sm border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
            <div className="flex items-center justify-between border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-900 px-3 py-1.5 shrink-0">
              <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {isToYaml
                  ? t('tool.propertiesYaml.yamlOutput')
                  : t('tool.propertiesYaml.propertiesOutput')}
              </span>
              <div className="flex items-center gap-2">
                <span role="status" className="text-xs text-gray-500 dark:text-gray-400">
                  {isProcessing && t('common.processing')}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(
                      output,
                      t('common.copiedResult'),
                      t('common.unableToCopy')
                    )
                  }
                  disabled={!canUseOutput}
                  className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title={t('common.copy')}
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
            <EditorPanel
              value={output}
              readOnly
              mode={isToYaml ? 'yaml' : 'text'}
              className="flex-1 min-h-0 border-0 shadow-none rounded-none"
            />
          </div>
          <FileDownload
            content={output}
            fileName={isToYaml ? 'application.yaml' : 'application.properties'}
            mimeType={getMimeType(isToYaml ? 'yaml' : 'txt')}
            disabled={!canUseOutput}
            className="self-start rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            {t('common.download')}
          </FileDownload>

          <div role="alert" className="empty:hidden">
            {message && (
              <ErrorBanner
                message={t('tool.propertiesYaml.failed')}
                details={message}
              />
            )}
            <IssueList
              title={t('tool.propertiesYaml.checkResult')}
              issues={issues}
            />
          </div>
        </div>
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
};

export const propertiesYamlTool: ToolModule<Conversion> = {
  defaultState: DEFAULT_STATE,
  Component: PropertiesYamlTool,
};
