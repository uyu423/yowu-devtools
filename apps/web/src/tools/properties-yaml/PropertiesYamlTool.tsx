import { useMemo } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { ActionBar } from '@/components/common/ActionBar';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { IssueList } from '@/components/common/IssueList';
import { ResultPanel } from '@/components/common/ResultPanel';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToolSetup } from '@/hooks/useToolSetup';
import { describeWorkerError, useWebWorker } from '@/hooks/useWebWorker';
import { getMimeType } from '@/lib/fileUtils';
import type { Conversion, ConversionResult } from './convert';
import { describeProblem, listWarnings } from './messages';
import { DEFAULT_STATE } from './state';

const createConverterWorker = () =>
  new Worker(new URL('../../workers/properties-yaml.worker.ts', import.meta.url), {
    type: 'module',
  });

const MAX_FILE_SIZE = 2 * 1024 * 1024;

export function PropertiesYamlTool() {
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

      <div className="flex flex-col gap-4 xl:h-[max(32rem,60dvh)] xl:flex-row">
        <div className="flex min-w-0 flex-col gap-4 xl:min-h-0 xl:flex-1">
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
            file={{
              onLoad: (source) => updateState({ source }),
              accept: isToYaml ? '.properties,.txt' : '.yaml,.yml',
              maxSize: MAX_FILE_SIZE,
            }}
            className="h-48 xl:h-auto xl:min-h-0 xl:flex-1"
            status={message ? 'error' : 'default'}
          />
          <ActionBar
            className="shrink-0"
            actions={
              <Button
                icon={ArrowRightLeft}
                onClick={handleSwap}
                disabled={!canUseOutput}
              >
                {t('tool.propertiesYaml.swap')}
              </Button>
            }
          >
            <SegmentedControl
              label={t('common.mode')}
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
              <div className="flex flex-wrap items-center gap-2">
                <span>{t('common.indent')}</span>
                <Select
                  label={t('common.indent')}
                  size="md"
                  value={String(state.indent) as '2' | '4'}
                  onChange={(indent) =>
                    updateState({ indent: Number(indent) as 2 | 4 })
                  }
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
                label={t('tool.propertiesYaml.asciiOnly')}
                help={t('tool.propertiesYaml.asciiOnlyTooltip')}
              />
            )}
          </ActionBar>
        </div>

        {/* One height with and without messages, so that the ad below stays */}
        <div className="flex h-80 min-w-0 flex-col gap-3 overflow-y-auto xl:h-auto xl:min-h-0 xl:flex-1">
          {message && (
            <ErrorBanner
              className="shrink-0"
              message={t('tool.propertiesYaml.failed')}
              details={message}
            />
          )}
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
            className="min-h-40 flex-1"
          />
          <div className="max-h-40 shrink-0 overflow-y-auto">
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
}
