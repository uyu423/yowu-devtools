import React from 'react';
import { Copy } from 'lucide-react';
import { EditorPanel } from './EditorPanel';
import { FileDownload } from './FileDownload';
import { copyToClipboard } from '@/lib/clipboard';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/useI18nHooks';

interface ResultPanelProps {
  /** Title displayed in the header */
  title: string;
  /** Result value to display */
  value: string;
  /** Toast message when copied */
  copyMessage: string;
  /** Copy button tooltip */
  copyTooltip?: string;
  /** Placeholder text when empty */
  placeholder?: string;
  /** Status indicator for the panel */
  status?: 'default' | 'success' | 'error';
  /** Editor panel height class */
  className?: string;
  /** Code editor mode */
  mode?: 'json' | 'yaml' | 'text';
  /** Whether copy is disabled (e.g., during error) */
  disabled?: boolean;
  /** Adds a button that saves the result as a file */
  download?: { fileName: string; mimeType?: string };
  /** Shows and announces that a new result is on its way. Set for tools that work in the background. */
  isProcessing?: boolean;
}

/**
 * A reusable result panel component with a header containing title and copy button,
 * and an EditorPanel for displaying results.
 *
 * @example
 * ```tsx
 * <ResultPanel
 *   title="Result"
 *   value={result}
 *   copyMessage="Copied to clipboard"
 *   placeholder="Result will appear here"
 *   status={error ? 'error' : 'success'}
 * />
 * ```
 */
export const ResultPanel: React.FC<ResultPanelProps> = ({
  title,
  value,
  copyMessage,
  copyTooltip,
  placeholder,
  status = 'default',
  className,
  mode = 'text',
  disabled = false,
  download,
  isProcessing,
}) => {
  const { t } = useI18n();
  const canCopy = Boolean(value) && !disabled;

  return (
    <div className="flex flex-col">
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-x-2 px-3 py-1.5',
          'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900',
          'shrink-0 rounded-t-md border border-b-0'
        )}
      >
        <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {title}
        </span>
        <div className="flex items-center gap-2">
          {isProcessing !== undefined && (
            <span role="status" className="text-xs text-gray-600 dark:text-gray-300">
              {isProcessing && t('common.processing')}
            </span>
          )}
          {download && (
            <FileDownload
              content={value}
              fileName={download.fileName}
              mimeType={download.mimeType}
              disabled={!canCopy}
              className="h-8 px-3 text-sm font-medium rounded-md border border-gray-500 dark:border-gray-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 enabled:hover:bg-gray-200 dark:enabled:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            />
          )}
          <button
            type="button"
            onClick={() =>
              canCopy && copyToClipboard(value, copyMessage, t('common.unableToCopy'))
            }
            disabled={!canCopy}
            className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title={copyTooltip ?? t('common.copy')}
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>
      <EditorPanel
        title=""
        value={value}
        readOnly
        mode={mode}
        placeholder={placeholder}
        className={cn('rounded-t-none', className)}
        status={status}
      />
    </div>
  );
};

