/**
 * AcknowledgmentModal - Required confirmation before first test run
 */

import React, { useState } from 'react';
import { Notice } from '@/components/common/Notice';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { Dialog } from '@/components/ui/Dialog';
import { useI18n } from '@/hooks/useI18nHooks';

interface AcknowledgmentModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AcknowledgmentModal: React.FC<AcknowledgmentModalProps> = ({
  isOpen,
  onConfirm,
  onCancel,
}) => {
  const { t } = useI18n();
  const [permissionChecked, setPermissionChecked] = useState(false);
  const [ipChecked, setIpChecked] = useState(false);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onCancel}
      title={t('tool.apiBurstTest.acknowledgment.title')}
      description={t('tool.apiBurstTest.acknowledgment.subtitle')}
      footer={
        <>
          <Button onClick={onCancel}>{t('common.cancel')}</Button>
          <Button
            variant="primary"
            onClick={onConfirm}
            disabled={!permissionChecked || !ipChecked}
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
          checked={permissionChecked}
          onChange={setPermissionChecked}
        />
        <CheckboxWithLabel
          label={t('tool.apiBurstTest.acknowledgment.ipVisible')}
          checked={ipChecked}
          onChange={setIpChecked}
        />
      </div>
    </Dialog>
  );
};

export default AcknowledgmentModal;
