/**
 * SendButton - Request send button with mode indicator
 */

import React from 'react';
import { Send, Square, Zap } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { useI18n } from '@/hooks/useI18nHooks';

interface SendButtonProps {
  onClick: () => void;
  onCancel?: () => void;
  isLoading?: boolean;
  mode?: 'direct' | 'extension';
  disabled?: boolean;
}

// Detect Mac for keyboard shortcut display
const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform);
const sendShortcut = isMac ? '⌘↵' : 'Ctrl+Enter';

export const SendButton: React.FC<SendButtonProps> = ({
  onClick,
  onCancel,
  isLoading,
  mode = 'direct',
  disabled,
}) => {
  const { t } = useI18n();

  // The same button for both, so that it keeps the focus
  return (
    <Tooltip content={isLoading ? 'Esc' : sendShortcut} className="shrink-0">
      {isLoading ? (
        <Button
          variant="danger"
          icon={Square}
          onClick={onCancel}
          className="h-10"
        >
          {t('tool.apiTester.cancel')}
        </Button>
      ) : (
        <Button
          variant="primary"
          icon={mode === 'extension' ? Zap : Send}
          onClick={onClick}
          disabled={disabled}
          className="h-10"
        >
          {t('tool.apiTester.send')}
        </Button>
      )}
    </Tooltip>
  );
};

export default SendButton;
