import { useState } from 'react';
import { Notice } from '@/components/common/Notice';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { Dialog } from '@/components/ui/Dialog';
import { useI18n } from '@/hooks/useI18nHooks';

interface AcknowledgmentModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asked before the first run of every visit. The answer is never saved. */
export function AcknowledgmentModal({
  onConfirm,
  onCancel,
}: AcknowledgmentModalProps) {
  const { t } = useI18n();
  const [hasPermission, setHasPermission] = useState(false);
  const [knowsIpIsVisible, setKnowsIpIsVisible] = useState(false);

  return (
    <Dialog
      isOpen
      onClose={onCancel}
      title={t('tool.apiBurstTest.acknowledgment.title')}
      description={t('tool.apiBurstTest.acknowledgment.subtitle')}
      footer={
        <>
          <Button onClick={onCancel}>{t('common.cancel')}</Button>
          <Button
            variant="primary"
            onClick={onConfirm}
            disabled={!hasPermission || !knowsIpIsVisible}
          >
            {t('tool.apiBurstTest.acknowledgment.confirm')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Notice>{t('tool.apiBurstTest.acknowledgment.warning')}</Notice>
        <CheckboxWithLabel
          label={t('tool.apiBurstTest.acknowledgment.permission')}
          checked={hasPermission}
          onChange={setHasPermission}
        />
        <CheckboxWithLabel
          label={t('tool.apiBurstTest.acknowledgment.ipVisible')}
          checked={knowsIpIsVisible}
          onChange={setKnowsIpIsVisible}
        />
      </div>
    </Dialog>
  );
}
