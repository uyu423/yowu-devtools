import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { FOCUS_RING } from '@/components/ui/controlStyles';
import { Spinner } from '@/components/ui/Spinner';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';

interface FileInputProps {
  onFileLoad: (content: string, fileName: string) => void;
  accept?: string; // File types to accept (e.g., '.json,.txt')
  maxSize?: number; // Max file size in bytes (default: 10MB)
  className?: string;
  disabled?: boolean;
}

function formatLimit(bytes: number) {
  const [value, unit] =
    bytes >= 1024 * 1024
      ? [bytes / 1024 / 1024, 'MB']
      : bytes >= 1024
        ? [bytes / 1024, 'KB']
        : [bytes, 'B'];
  return `${Number(value.toFixed(1))}${unit}`;
}

/** Same rules as the `accept` attribute, which dropped files bypass */
function isAccepted(file: File, accept: string) {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .toLowerCase()
    .split(',')
    .map((rule) => rule.trim())
    .some((rule) => {
      if (rule === '*/*') return true;
      if (rule.startsWith('.')) return name.endsWith(rule);
      if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

/** Reads a text file that is chosen with the button or dropped on it */
export function FileInput({
  onFileLoad,
  accept,
  maxSize = 10 * 1024 * 1024, // 10MB default
  className,
  disabled = false,
}: FileInputProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > maxSize) {
      toast.error(
        t('common.fileTooLarge').replace('{size}MB', formatLimit(maxSize))
      );
      return;
    }

    setIsLoading(true);
    try {
      const content = await file.text();
      onFileLoad(content, file.name);
      toast.success(
        t('common.fileLoadedSuccess').replace('{name}', () => file.name)
      );
    } catch (error) {
      console.error('Error reading file:', error);
      toast.error(t('common.fileReadFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;

    const file = e.dataTransfer.files[0];
    if (accept && file && !isAccepted(file, accept)) {
      toast.error(t('common.fileTypeNotAccepted').replace('{types}', accept));
      return;
    }
    readFile(file);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    readFile(e.target.files?.[0]);
    // Reset input so same file can be selected again
    e.target.value = '';
  };

  return (
    <div
      className={cn('relative', className)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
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
            <span className="text-xs text-muted">
              {accept
                ? `${t('common.accepted')}: ${accept}`
                : t('common.allTextFiles')}{' '}
              • {t('common.max')} {formatLimit(maxSize)}
            </span>
          </>
        )}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileInputChange}
        className="hidden"
        disabled={disabled}
      />
    </div>
  );
}
