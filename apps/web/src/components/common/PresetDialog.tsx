import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/utils';

export interface PresetImportResult {
  success: boolean;
  count: number;
  /** Key of a text */
  error?: string;
}

export interface PresetDialogProps<P extends { id: string }> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  /** Form that adds a preset */
  children: ReactNode;
  presets: readonly P[];
  /** Name of a preset and what it contains. Inline elements only. */
  renderPreset: (preset: P) => ReactNode;
  /** Shows its own message. The dialog closes. */
  onSelect: (preset: P) => void;
  onRemovePreset: (id: string) => void;
  onClearAll: () => void;
  onExport: () => void;
  onImport: (file: File) => Promise<PresetImportResult>;
  t: (key: string) => string;
}

/** Saved presets of a tool: add, load, remove, export and import */
export function PresetDialog<P extends { id: string }>({
  isOpen,
  onClose,
  title,
  children,
  presets,
  renderPreset,
  onSelect,
  onRemovePreset,
  onClearAll,
  onExport,
  onImport,
  t,
}: PresetDialogProps<P>) {
  const [isClearing, setIsClearing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isEmpty = presets.length === 0;

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    const result = await onImport(file);
    if (result.success) {
      toast.success(
        t('common.preset.importSuccess').replace('{count}', String(result.count))
      );
    } else {
      toast.error(t(result.error ?? 'common.preset.importFailed'));
    }
    // So that the same file can be chosen again
    input.value = '';
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="lg"
      closeLabel={t('common.close')}
      footer={
        <>
          <Button
            variant="ghost"
            icon={Download}
            title={t('common.preset.exportAll')}
            disabled={isEmpty}
            onClick={onExport}
          >
            {t('common.export')}
          </Button>
          <Button
            variant="ghost"
            icon={Upload}
            title={t('common.preset.importAll')}
            onClick={() => fileInputRef.current?.click()}
          >
            {t('common.import')}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            icon={Trash2}
            disabled={isEmpty}
            onClick={() => setIsClearing(true)}
            className="ml-auto"
          >
            {t('common.preset.clearAll')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {children}
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">
            {t('common.preset.savedPresets')} ({presets.length})
          </h3>
          {isEmpty ? (
            <EmptyState>{t('common.preset.noPresets')}</EmptyState>
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {presets.map((preset) => (
                <li key={preset.id} className="flex items-center gap-1 pr-1">
                  <button
                    type="button"
                    title={t('common.preset.load')}
                    onClick={() => {
                      onSelect(preset);
                      onClose();
                    }}
                    className={cn(
                      'min-w-0 flex-1 cursor-pointer rounded-lg px-3 py-2 text-left text-sm',
                      'transition-colors duration-150 hover:bg-surface-hover',
                      FOCUS_RING_INSET
                    )}
                  >
                    {renderPreset(preset)}
                  </button>
                  <IconButton
                    icon={Trash2}
                    label={t('common.preset.remove')}
                    onClick={() => {
                      onRemovePreset(preset.id);
                      toast.success(t('common.preset.removed'));
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <ConfirmDialog
        isOpen={isClearing}
        title={t('common.preset.clearQuestion')}
        message={t('common.preset.clearWarning').replace(
          '{count}',
          String(presets.length)
        )}
        confirmLabel={t('common.preset.clearAll')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('common.close')}
        onCancel={() => setIsClearing(false)}
        onConfirm={() => {
          onClearAll();
          setIsClearing(false);
          toast.success(t('common.preset.clearedAll'));
        }}
      />
    </Dialog>
  );
}
