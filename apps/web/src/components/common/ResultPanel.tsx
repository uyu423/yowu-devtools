import type { ReactNode } from 'react';
import { CopyButton } from '@/components/ui/CopyButton';
import { useI18n } from '@/hooks/useI18nHooks';
import { EditorPanel } from './EditorPanel';
import { FileDownload } from './FileDownload';

interface ResultPanelProps {
  title: string;
  value: string;
  /** Text of the toast */
  copyMessage: string;
  /** Name of the copy button. Default: "Copy". */
  copyTooltip?: string;
  placeholder?: string;
  status?: 'default' | 'error';
  /** Height of the panel with its header */
  className?: string;
  mode?: 'json' | 'yaml' | 'text';
  /** The value is out of date or wrong: no copy and no download */
  disabled?: boolean;
  /** Adds a button that saves the result as a file */
  download?: { fileName: string; mimeType?: string };
  /** Shows and announces that a new result is on its way. Set for tools that work in the background. */
  isProcessing?: boolean;
  /** More buttons of size `sm` before copy and download */
  actions?: ReactNode;
}

/** Read-only `EditorPanel` with copy and download in its header */
export function ResultPanel({
  title,
  value,
  copyMessage,
  copyTooltip,
  placeholder,
  status,
  className,
  mode,
  disabled = false,
  download,
  isProcessing,
  actions,
}: ResultPanelProps) {
  const { t } = useI18n();

  return (
    <EditorPanel
      title={title}
      value={value}
      readOnly
      mode={mode}
      placeholder={placeholder}
      className={className}
      status={status}
      actions={
        <>
          {isProcessing !== undefined && (
            <span role="status" className="text-xs text-muted">
              {isProcessing && t('common.processing')}
            </span>
          )}
          {actions}
          {download && (
            <FileDownload
              content={value}
              fileName={download.fileName}
              mimeType={download.mimeType}
              disabled={disabled}
              size="sm"
              className="my-0.5 pointer-coarse:min-h-11"
            />
          )}
          <CopyButton
            value={value}
            label={copyTooltip}
            message={copyMessage}
            disabled={disabled}
            size="sm"
            className="pointer-coarse:size-11"
          />
        </>
      }
    />
  );
}
