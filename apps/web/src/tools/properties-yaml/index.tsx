/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { ActionBar } from '@/components/common/ActionBar';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { FileInput } from '@/components/common/FileInput';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { IssueList } from '@/components/common/IssueList';
import { ModeToggle } from '@/components/common/ModeToggle';
import { ResultPanel } from '@/components/common/ResultPanel';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { Select } from '@/components/ui/Select';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToolSetup } from '@/hooks/useToolSetup';
import { describeWorkerError, useWebWorker } from '@/hooks/useWebWorker';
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
  // Spring Boot reads .properties files as ISO-8859-1
  asciiOnly: true,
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

      <ActionBar className="mb-4 flex-wrap gap-x-6 gap-y-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 text-sm text-gray-900 dark:text-gray-100">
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
          <CheckboxWithLabel
            checked={state.asciiOnly}
            onChange={(asciiOnly) => updateState({ asciiOnly })}
            labelClassName="py-1"
            label={
              <OptionLabel tooltip={t('tool.propertiesYaml.asciiOnlyTooltip')}>
                {t('tool.propertiesYaml.asciiOnly')}
              </OptionLabel>
            }
          />
        )}
      </ActionBar>

      <div className="flex flex-col xl:flex-row gap-4">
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
            className="h-64 xl:h-[28rem]"
            status={message ? 'error' : 'default'}
          />
          <FileInput
            onFileLoad={(source) => updateState({ source })}
            accept={isToYaml ? '.properties,.txt' : '.yaml,.yml'}
            maxSize={MAX_FILE_SIZE}
            className="w-full"
          />
        </div>

        <div className="flex-none flex items-center justify-center xl:h-[28rem]">
          <button
            type="button"
            onClick={handleSwap}
            disabled={!canUseOutput}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-gray-500 dark:border-gray-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 enabled:hover:bg-gray-200 dark:enabled:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label={t('tool.propertiesYaml.swap')}
            title={t('tool.propertiesYaml.swap')}
          >
            <ArrowRightLeft aria-hidden className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <div role="alert" className="empty:hidden">
            {message && (
              <ErrorBanner
                message={t('tool.propertiesYaml.failed')}
                details={message}
              />
            )}
          </div>
          <ResultPanel
            title={
              isToYaml
                ? t('tool.propertiesYaml.yamlOutput')
                : t('tool.propertiesYaml.propertiesOutput')
            }
            value={output}
            mode={isToYaml ? 'yaml' : 'text'}
            copyMessage={t('common.copiedResult')}
            disabled={!canUseOutput}
            download={{
              fileName: isToYaml ? 'application.yaml' : 'application.properties',
              mimeType: getMimeType(isToYaml ? 'yaml' : 'txt'),
            }}
            isProcessing={isProcessing}
            className="h-64 xl:h-[25.2rem]"
          />
          <div aria-live="polite">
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
