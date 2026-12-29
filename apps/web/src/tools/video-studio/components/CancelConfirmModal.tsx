import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface CancelConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  t: (key: string) => string;
}

/** Asks before the processing of a video is cancelled */
export const CancelConfirmModal = ({ t, ...props }: CancelConfirmModalProps) => (
  <ConfirmDialog
    {...props}
    title={t('tool.videoStudio.cancelProcessingTitle')}
    message={t('tool.videoStudio.cancelProcessingWarning')}
    confirmLabel={t('tool.videoStudio.cancelProcessing')}
    cancelLabel={t('tool.videoStudio.continueProcessing')}
    closeLabel={t('common.close')}
  />
);
