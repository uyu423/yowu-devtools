import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface LeaveConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  t: (key: string) => string;
}

/** Asks before the page is left while a video is processed */
export const LeaveConfirmModal = ({ t, ...props }: LeaveConfirmModalProps) => (
  <ConfirmDialog
    {...props}
    title={t('tool.videoStudio.leavePageTitle')}
    message={t('tool.videoStudio.leavePageWarning')}
    confirmLabel={t('tool.videoStudio.leavePage')}
    cancelLabel={t('tool.videoStudio.stayOnPage')}
    closeLabel={t('common.close')}
  />
);
