import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { toast } from 'sonner';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { formatNumber } from '@/lib/format';

export interface FileSource {
  /** Gets the content of a text file */
  onLoad?: (content: string, fileName: string) => void;
  /** Gets the file itself, of any type, instead of its text */
  onFile?: (file: File) => void;
  /** Like the attribute, for example ".json,.txt" */
  accept?: string;
  /** In bytes. Default: 10 MB. */
  maxSize?: number;
}

function formatLimit(bytes: number, locale: string) {
  const [value, unit] =
    bytes >= 1024 * 1024
      ? [bytes / 1024 / 1024, 'MB']
      : bytes >= 1024
        ? [bytes / 1024, 'KB']
        : [bytes, 'B'];
  return `${formatNumber(value, locale, { maximumFractionDigits: 1 })}${unit}`;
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

/** Takes a file that is chosen in a dialog or dropped on an element */
export function useFileLoader({
  onLoad,
  onFile,
  accept,
  maxSize = 10 * 1024 * 1024,
}: FileSource) {
  const { t, locale } = useOptionalI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > maxSize) {
      toast.error(
        t('common.fileTooLarge').replace('{size}MB', formatLimit(maxSize, locale))
      );
      return;
    }
    if (onFile) {
      onFile(file);
      return;
    }

    setIsLoading(true);
    try {
      const content = await file.text();
      onLoad?.(content, file.name);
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

  const handleDrag = (event: DragEvent, isOver: boolean) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(isOver);
  };

  const types = accept
    ? `${t('common.accepted')}: ${accept}`
    : t(onFile ? 'common.allFiles' : 'common.allTextFiles');

  return {
    inputRef,
    isDragging,
    isLoading,
    /** Accepted types and size limit */
    limits: `${types} • ${t('common.max')} ${formatLimit(maxSize, locale)}`,
    openDialog: () => inputRef.current?.click(),
    onChoose: (event: ChangeEvent<HTMLInputElement>) => {
      readFile(event.target.files?.[0]);
      // The same file can be chosen again
      event.target.value = '';
    },
    onDragOver: (event: DragEvent) => handleDrag(event, true),
    onDragLeave: (event: DragEvent) => {
      // The pointer may only have moved to another part of the element
      const isInside = event.currentTarget.contains(
        event.relatedTarget as Node | null
      );
      handleDrag(event, isInside);
    },
    onDrop: (event: DragEvent) => {
      handleDrag(event, false);
      const file = event.dataTransfer.files[0];
      if (accept && file && !isAccepted(file, accept)) {
        toast.error(t('common.fileTypeNotAccepted').replace('{types}', accept));
        return;
      }
      readFile(file);
    },
  };
}
