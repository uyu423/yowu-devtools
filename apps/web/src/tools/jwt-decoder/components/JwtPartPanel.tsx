import { JsonTreeView } from '@/components/common/JsonTreeView';
import { Panel } from '@/components/common/Panel';
import { FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import { CopyButton } from '@/components/ui/CopyButton';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';

interface JwtPartPanelProps {
  title: string;
  help: string;
  value: Record<string, unknown>;
  /** The part as it is in the token */
  raw: string;
}

/** Header or payload of a token. Fills the height of its parent and scrolls inside. */
export function JwtPartPanel({ title, help, value, raw }: JwtPartPanelProps) {
  const { t } = useI18n();
  const text = JSON.stringify(value, null, 2);
  return (
    <Panel
      title={title}
      help={help}
      actions={
        <CopyButton
          value={text}
          label={t('common.copyItem').replace('{name}', title)}
          size="sm"
          className="pointer-coarse:size-11"
        />
      }
      className="min-h-0 overflow-hidden"
      contentClassName="flex flex-col"
    >
      <JsonTreeView
        text={text}
        expandLevel={Infinity}
        className="min-h-0 flex-1 p-3"
      />
      <p
        role="group"
        aria-label={`${title}, ${t('tool.jwtDecoder.raw')}`}
        tabIndex={0}
        className={cn(
          'max-h-13 shrink-0 overflow-y-auto border-t border-line px-3 py-2 font-mono text-xs break-all text-muted',
          FOCUS_RING_INSET
        )}
      >
        {t('tool.jwtDecoder.raw')}: {raw}
      </p>
    </Panel>
  );
}
