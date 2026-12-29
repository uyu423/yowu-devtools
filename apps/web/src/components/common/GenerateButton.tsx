import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';
import { getRunShortcut } from '@/lib/platform';

interface GenerateButtonProps {
  children: string;
  onClick: () => void;
}

/** Primary action of a generator, also with Ctrl+Enter or Cmd+Enter */
export function GenerateButton({ children, onClick }: GenerateButtonProps) {
  useGlobalKeyDown((event) => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    onClick();
  });

  return (
    <Tooltip content={getRunShortcut()}>
      <Button variant="primary" onClick={onClick}>
        {children}
      </Button>
    </Tooltip>
  );
}
