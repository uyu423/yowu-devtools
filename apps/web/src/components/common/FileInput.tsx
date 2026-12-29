import { Upload } from 'lucide-react';
import { FOCUS_RING } from '@/components/ui/controlStyles';
import { Spinner } from '@/components/ui/Spinner';
import { useFileLoader } from '@/hooks/useFileLoader';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';

interface FileInputProps {
  onFileLoad: (content: string, fileName: string) => void;
  accept?: string; // File types to accept (e.g., '.json,.txt')
  maxSize?: number; // Max file size in bytes (default: 10MB)
  className?: string;
  disabled?: boolean;
}

/**
 * Large area that reads a text file. The input of a tool does not need it: use
 * `file` of `EditorPanel`.
 */
export function FileInput({
  onFileLoad,
  accept,
  maxSize,
  className,
  disabled = false,
}: FileInputProps) {
  const { t } = useI18n();
  const {
    inputRef,
    isDragging,
    isLoading,
    limits,
    openDialog,
    onChoose,
    ...dropHandlers
  } = useFileLoader({ onLoad: onFileLoad, accept, maxSize, disabled });

  return (
    <div className={cn('relative', className)} {...dropHandlers}>
      <button
        type="button"
        onClick={openDialog}
        disabled={disabled}
        className={cn(
          'flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed p-6 text-center',
          'transition-colors duration-150 not-disabled:hover:bg-surface-hover',
          'disabled:cursor-not-allowed disabled:opacity-50',
          FOCUS_RING,
          isDragging ? 'border-accent bg-surface-selected' : 'border-control'
        )}
      >
        {isLoading ? (
          <Spinner label={t('common.loadingFile')} />
        ) : (
          <>
            <Upload aria-hidden className="size-6 text-muted" />
            <span className="text-sm font-medium text-foreground">
              {t('common.dropFileOrClick')}
            </span>
            <span className="text-xs text-muted">{limits}</span>
          </>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={onChoose}
        className="hidden"
        disabled={disabled}
      />
    </div>
  );
}
