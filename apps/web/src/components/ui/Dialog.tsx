import { useId, useRef, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { cn } from '@/lib/utils';
import { IconButton } from './IconButton';
import { useDialog } from './useDialog';

export interface ModalProps {
  isOpen: boolean;
  /** Close button, Escape and a click on the backdrop */
  onClose: () => void;
  title: string;
  /** Stands under the title and is read with it */
  description?: string;
  children?: ReactNode;
  /** Icon buttons before the close button */
  headerActions?: ReactNode;
  /** `Button`s, the primary one last */
  footer?: ReactNode;
  /** Gets the focus first. Default: the dialog itself. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  closeLabel?: string;
}

/** Backdrop, header, scrolling content and footer of `Dialog` and `Drawer` */
export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  headerActions,
  footer,
  initialFocusRef,
  closeLabel,
  backdropClassName,
  boxClassName,
}: ModalProps & { backdropClassName: string; boxClassName: string }) {
  const { t } = useOptionalI18n();
  const ref = useDialog(isOpen, onClose, initialFocusRef);
  const id = useId();
  const pressedBackdrop = useRef(false);

  if (!isOpen) return null;

  const isBackdrop = (event: MouseEvent) => event.target === event.currentTarget;
  // In the body: a parent with a transform would limit `fixed` to itself
  return createPortal(
    <div
      className={cn('fixed inset-0 z-50 flex bg-black/50', backdropClassName)}
      // Selecting text may end on the backdrop. Only a whole click closes.
      onMouseDown={(event) => {
        pressedBackdrop.current = isBackdrop(event);
      }}
      onClick={(event) => {
        if (isBackdrop(event) && pressedBackdrop.current) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={description && `${id}-description`}
        tabIndex={-1}
        className={cn(
          'flex w-full flex-col overflow-hidden border-line bg-surface text-foreground shadow-xl outline-hidden',
          boxClassName
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-line px-4 py-3">
          <div className="min-w-0 py-1">
            <h2
              id={`${id}-title`}
              className="text-lg font-semibold break-words"
            >
              {title}
            </h2>
            {description && (
              <p id={`${id}-description`} className="text-sm text-muted">
                {description}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {headerActions}
            <IconButton
              icon={X}
              label={closeLabel ?? t('common.close')}
              onClick={onClose}
            />
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          {children}
        </div>
        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

interface DialogProps extends ModalProps {
  /** `sm` for questions, `lg` for lists and forms */
  size?: 'sm' | 'lg';
}

export function Dialog({ size = 'sm', ...props }: DialogProps) {
  return (
    <Modal
      {...props}
      backdropClassName="items-center justify-center p-safe-4"
      boxClassName={cn(
        'max-h-full rounded-lg border',
        size === 'sm' ? 'max-w-md' : 'max-w-2xl'
      )}
    />
  );
}
