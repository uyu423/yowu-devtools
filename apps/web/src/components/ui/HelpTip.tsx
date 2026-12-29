import { useId } from 'react';
import { CircleHelp } from 'lucide-react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { FOCUS_RING } from './controlStyles';
import { Tooltip } from './Tooltip';

interface HelpTipProps {
  content: string;
  /** ID of the text that the help is about. It becomes part of the name. */
  labelId?: string;
  position?: 'auto' | 'top' | 'bottom' | 'left' | 'right';
}

/**
 * Help icon that opens its explanation by hover, focus, click and touch.
 * Do not put it into a <label>: it would become part of the name of the control.
 */
export function HelpTip({ content, labelId, position }: HelpTipProps) {
  const { t } = useOptionalI18n();
  const id = useId();
  return (
    <Tooltip content={content} position={position} nowrap={false} opensOnClick>
      <button
        type="button"
        id={id}
        aria-label={t('common.help')}
        aria-labelledby={labelId && `${id} ${labelId}`}
        className={`inline-flex size-6 cursor-help items-center justify-center rounded-sm text-muted hover:text-foreground ${FOCUS_RING}`}
      >
        <CircleHelp aria-hidden className="size-4" />
      </button>
    </Tooltip>
  );
}
