import { useRef } from 'react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { Button } from './Button';
import { Dialog } from './Dialog';

interface ConfirmDialogProps {
  isOpen: boolean;
  /** Close it here. The dialog does not close itself. */
  onConfirm: () => void;
  onCancel: () => void;
  /** The question */
  title: string;
  /** Names what is lost */
  message: string;
  /** Repeats the verb of the title, such as "Delete" */
  confirmLabel: string;
  /** Default: "Cancel" */
  cancelLabel?: string;
  /** Default: "Close" */
  closeLabel?: string;
}

/** Asks before something is lost. The focus starts on the safe answer. */
export function ConfirmDialog({
  isOpen,
  onConfirm,
  onCancel,
  title,
  message,
  confirmLabel,
  cancelLabel,
  closeLabel,
}: ConfirmDialogProps) {
  const { t } = useOptionalI18n();
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      initialFocusRef={cancelRef}
      closeLabel={closeLabel}
      footer={
        <>
          <Button ref={cancelRef} onClick={onCancel}>
            {cancelLabel ?? t('common.cancel')}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm [overflow-wrap:anywhere]">{message}</p>
    </Dialog>
  );
}
