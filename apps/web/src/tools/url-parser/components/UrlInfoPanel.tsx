import { Panel } from '@/components/common/Panel';
import { CopyButton } from '@/components/ui/CopyButton';
import { useI18n } from '@/hooks/useI18nHooks';
import type { UrlInfo } from '../parse';

/** Parts of a URL with the key of the message after copying */
const URL_PARTS = [
  ['protocol', 'copiedProtocol'],
  ['host', 'copiedHost'],
  ['path', 'copiedPath'],
  ['fragment', 'copiedFragment'],
] as const;

export function UrlInfoPanel({ urlInfo }: { urlInfo: UrlInfo }) {
  const { t } = useI18n();
  return (
    <Panel
      title={t('tool.urlParser.urlInformation')}
      contentClassName="divide-y divide-line overflow-y-auto px-3"
    >
      {URL_PARTS.map(([part, message]) => {
        const value = urlInfo[part];
        if (!value) return null;
        const name = t(`tool.urlParser.${part}`);
        return (
          <div key={part} className="flex items-center gap-2 py-1">
            <span className="w-20 shrink-0 font-medium text-muted">{name}:</span>
            <span translate="no" className="min-w-0 flex-1 font-mono break-all">
              {value}
            </span>
            <CopyButton
              size="sm"
              value={value}
              label={t('common.copyItem').replace('{name}', () => name)}
              message={t(`tool.urlParser.${message}`)}
            />
          </div>
        );
      })}
    </Panel>
  );
}
