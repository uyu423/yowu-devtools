import { FileJson } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18nHooks';
import { buildLocalePath } from '@/lib/i18nUtils';

interface OpenInJsonButtonProps {
  value: string;
  /** Shows only "JSON", for a row of a table */
  isShort?: boolean;
}

/** Opens a value in the JSON Viewer. Router state keeps it out of the address. */
export function OpenInJsonButton({ value, isShort = false }: OpenInJsonButtonProps) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const name = t('common.openInJsonViewer');

  const open = () =>
    navigate(buildLocalePath(locale, '/json'), {
      state: {
        tool: 'json',
        input: value,
        indent: 2,
        sortKeys: false,
        viewMode: 'tree',
        expandLevel: 5,
      },
    });

  return (
    <Button
      size="sm"
      icon={FileJson}
      onClick={open}
      aria-label={isShort ? name : undefined}
      title={isShort ? name : undefined}
    >
      {isShort ? 'JSON' : name}
    </Button>
  );
}
