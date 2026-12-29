/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import { AlertTriangle, CircleX, Copy, Info } from 'lucide-react';
import { ActionBar } from '@/components/common/ActionBar';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { FileDownload } from '@/components/common/FileDownload';
import { FileInput } from '@/components/common/FileInput';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { ModeToggle } from '@/components/common/ModeToggle';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { Select } from '@/components/ui/Select';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToolSetup } from '@/hooks/useToolSetup';
import { describeWorkerError, useWebWorker } from '@/hooks/useWebWorker';
import { copyToClipboard } from '@/lib/clipboard';
import type { ToolModule } from '@/tools/types';
import type { Indent, KeywordCase } from './format';
import { describeProblem, joinStatements, listIssues } from './messages';
import type { SqlMode, SqlRequest, SqlResult } from './process';
import type { Dialect } from './tokenizer';

const createSqlWorker = () =>
  new Worker(new URL('../../workers/sql-formatter.worker.ts', import.meta.url), {
    type: 'module',
  });

interface SqlToolState {
  source: string;
  parameters: string;
  mode: SqlMode;
  dialect: Dialect;
  indent: Indent;
  keywordCase: KeywordCase;
  isPretty: boolean;
}

const DEFAULT_STATE: SqlToolState = {
  source: '',
  parameters: '',
  mode: 'format',
  dialect: 'mysql',
  indent: '2',
  keywordCase: 'upper',
  isPretty: true,
};

const DIALECT_OPTIONS: { value: Dialect; label: string }[] = [
  { value: 'mysql', label: 'MySQL' },
  { value: 'mariadb', label: 'MariaDB' },
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'oracle', label: 'Oracle (PL/SQL)' },
  { value: 'sqlserver', label: 'SQL Server' },
  { value: 'sqlite', label: 'SQLite' },
];

const MAX_FILE_SIZE = 1024 * 1024;
const MAX_SHOWN_ISSUES = 20;

const SqlTool: React.FC = () => {
  const { state, updateState, resetState, t, handleShare, shareModalProps } =
    useToolSetup<SqlToolState>('sql', 'sql', DEFAULT_STATE);
  const isRestoring = state.mode === 'restore';

  const settledState = useDebouncedValue(state, 250);
  const request = useMemo<SqlRequest | null>(
    () => (settledState.source.trim() ? settledState : null),
    [settledState]
  );
  // Always in a worker, which also keeps the formatter out of the first load
  const { result, isProcessing, error } = useWebWorker<SqlRequest, SqlResult>({
    workerUrl: createSqlWorker,
    shouldUseWorker: true,
    request,
    timeout: 30_000,
  });
  const isCurrent = settledState === state && !isProcessing;

  const problem = result?.problem;
  const message =
    describeWorkerError(error, t) ?? (problem && describeProblem(problem, t));
  const statements = result?.statements;
  const [output, issues] = useMemo(
    () =>
      statements
        ? [joinStatements(statements, t), listIssues(statements, t)]
        : ['', []],
    [statements, t]
  );
  const hasErrors = issues.some(({ isError }) => isError);
  const canUseOutput = output !== '' && isCurrent;
  const hasLayout = isRestoring ? state.isPretty : state.mode === 'format';

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-[90rem] mx-auto">
      <ToolHeader
        title={t('tool.sql.title')}
        description={t('tool.sql.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <ActionBar className="mb-4 flex-wrap gap-x-6 gap-y-3 rounded-lg border dark:border-gray-700 bg-white dark:bg-gray-800 p-4 text-sm text-gray-700 dark:text-gray-300 shadow-sm">
        <ModeToggle
          className="max-w-full flex-wrap"
          options={[
            { value: 'format' as const, label: t('common.format') },
            { value: 'minify' as const, label: t('common.minify') },
            { value: 'restore' as const, label: t('tool.sql.restore') },
          ]}
          value={state.mode}
          onChange={(mode) => updateState({ mode })}
        />
        <div className="flex items-center gap-2">
          <OptionLabel tooltip={t('tool.sql.dialectTooltip')}>
            {t('tool.sql.dialect')}
          </OptionLabel>
          <Select
            title={t('tool.sql.dialect')}
            value={state.dialect}
            onChange={(dialect) => updateState({ dialect })}
            options={DIALECT_OPTIONS}
          />
        </div>
        {isRestoring && (
          <label className="flex items-center gap-2 py-1 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-500 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:ring-offset-0 cursor-pointer"
              checked={state.isPretty}
              onChange={(event) => updateState({ isPretty: event.target.checked })}
            />
            {t('tool.sql.formatResult')}
          </label>
        )}
        {hasLayout && (
          <>
            <div className="flex items-center gap-2">
              <span>{t('common.indent')}</span>
              <Select
                title={t('common.indent')}
                value={state.indent}
                onChange={(indent) => updateState({ indent })}
                options={[
                  { value: '2', label: t('common.spaces2') },
                  { value: '4', label: t('common.spaces4') },
                  { value: 'tab', label: t('tool.sql.tab') },
                ]}
              />
            </div>
            <div className="flex items-center gap-2">
              <span>{t('tool.sql.keywordCase')}</span>
              <Select
                title={t('tool.sql.keywordCase')}
                value={state.keywordCase}
                onChange={(keywordCase) => updateState({ keywordCase })}
                options={[
                  { value: 'upper', label: t('tool.sql.upper') },
                  { value: 'lower', label: t('tool.sql.lower') },
                  { value: 'preserve', label: t('tool.sql.preserve') },
                ]}
              />
            </div>
          </>
        )}
      </ActionBar>

      {isRestoring && (
        <p className="mb-4 flex items-start gap-3 rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 px-3 py-2 text-sm text-blue-800 dark:text-blue-200">
          <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          {t('tool.sql.notForQueries')}
        </p>
      )}

      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <EditorPanel
            title={isRestoring ? t('tool.sql.logInput') : t('tool.sql.sqlInput')}
            value={state.source}
            onChange={(source) => updateState({ source })}
            placeholder={
              isRestoring
                ? t('tool.sql.logPlaceholder')
                : t('tool.sql.sqlPlaceholder')
            }
            className={isRestoring ? 'h-64 lg:h-72' : 'h-64 lg:h-[28rem]'}
            status={message ? 'error' : 'default'}
          />
          {isRestoring && (
            <EditorPanel
              title={t('tool.sql.parametersInput')}
              titleTooltip={t('tool.sql.parametersTooltip')}
              value={state.parameters}
              onChange={(parameters) => updateState({ parameters })}
              placeholder={t('tool.sql.parametersPlaceholder')}
              className="h-36"
            />
          )}
          <FileInput
            onFileLoad={(source) => updateState({ source })}
            accept=".sql,.log,.txt"
            maxSize={MAX_FILE_SIZE}
            className="w-full"
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <div className="flex h-64 lg:h-[28rem] flex-col overflow-hidden rounded-md border shadow-sm border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
            <div className="flex items-center justify-between border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-900 px-3 py-1.5 shrink-0">
              <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {t('common.result')}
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
              className="flex-1 min-h-0 border-0 shadow-none rounded-none"
            />
          </div>
          <FileDownload
            content={output}
            fileName="output.sql"
            disabled={!canUseOutput}
            className="self-start rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            {t('common.download')}
          </FileDownload>

          <div role="alert" className="empty:hidden">
            {message && (
              <ErrorBanner message={t('tool.sql.failed')} details={message} />
            )}
            {problem?.code === 'isLog' && (
              <button
                type="button"
                onClick={() => updateState({ mode: 'restore' })}
                className="mt-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                {t('tool.sql.restore')}
              </button>
            )}
            {issues.length > 0 && (
              <div
                className={
                  hasErrors
                    ? 'rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/30 px-3 py-2 text-sm text-red-800 dark:text-red-200'
                    : 'rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 px-3 py-2 text-sm text-amber-800 dark:text-amber-200'
                }
              >
                <p className="font-semibold">{t('tool.sql.checkStatements')}</p>
                <ul className="mt-1 space-y-1">
                  {issues.slice(0, MAX_SHOWN_ISSUES).map(({ id, isError, text }) => (
                    <li key={id} className="flex items-start gap-2">
                      {isError ? (
                        <CircleX aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                      )}
                      <span className="min-w-0 break-words">{text}</span>
                    </li>
                  ))}
                </ul>
                {issues.length > MAX_SHOWN_ISSUES && (
                  <p className="mt-1">
                    {t('tool.sql.moreIssues').replace(
                      '{count}',
                      String(issues.length - MAX_SHOWN_ISSUES)
                    )}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
};

export const sqlTool: ToolModule<SqlToolState> = {
  defaultState: DEFAULT_STATE,
  Component: SqlTool,
};
