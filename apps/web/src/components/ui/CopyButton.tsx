import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { copyToClipboard } from '@/lib/clipboard';
import { Button } from './Button';
import type { ControlSize } from './controlStyles';
import { IconButton } from './IconButton';

const CHECK_DURATION = 2000;

interface CopyButtonProps {
  /** Without a value the button is disabled */
  value: string;
  /** Says what is copied if there are several, for example "Copy URL" */
  label?: string;
  /** Text of the toast */
  message?: string;
  /** Shows the label next to the icon */
  hasText?: boolean;
  disabled?: boolean;
  size?: ControlSize;
  className?: string;
}

export function CopyButton({
  value,
  label,
  message,
  hasText = false,
  disabled = false,
  size,
  className,
}: CopyButtonProps) {
  const { t } = useOptionalI18n();
  /** Counts the copies, so that a second one shows the check for longer */
  const [copies, setCopies] = useState(0);

  useEffect(() => {
    if (!copies) return;
    const timer = setTimeout(() => setCopies(0), CHECK_DURATION);
    return () => clearTimeout(timer);
  }, [copies]);

  const copy = async () => {
    const isCopied = await copyToClipboard(
      value,
      message ?? t('common.copiedToClipboard'),
      t('common.unableToCopy')
    );
    setCopies((count) => (isCopied ? count + 1 : 0));
  };

  const name = label ?? t('common.copy');
  const shared = {
    icon: copies ? Check : Copy,
    disabled: disabled || !value,
    onClick: copy,
    size,
    className,
  };
  return hasText ? (
    <Button {...shared}>{name}</Button>
  ) : (
    <IconButton {...shared} label={name} />
  );
}
