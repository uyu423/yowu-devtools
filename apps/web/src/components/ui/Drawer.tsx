import { cn } from '@/lib/utils';
import { Modal, type ModalProps } from './Dialog';

interface DrawerProps extends ModalProps {
  /** Right for history, left for navigation */
  side?: 'left' | 'right';
}

/** A dialog at the edge of the screen for a list next to the work */
export function Drawer({ side = 'right', ...props }: DrawerProps) {
  return (
    <Modal
      {...props}
      backdropClassName={side === 'right' ? 'justify-end pl-4' : 'pr-4'}
      boxClassName={cn(
        'h-full max-w-96 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]',
        side === 'right'
          ? 'animate-slide-in-right border-l pr-[env(safe-area-inset-right)]'
          : 'animate-slide-in-left border-r pl-[env(safe-area-inset-left)]'
      )}
    />
  );
}
