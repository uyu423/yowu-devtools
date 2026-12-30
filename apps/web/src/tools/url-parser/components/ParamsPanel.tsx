import { Panel } from '@/components/common/Panel';
import { Badge } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatNumber } from '@/lib/format';
import type { ParsedParam } from '../parse';

export function ParamsPanel({
  params,
  queryString,
  showDecoded,
  showRaw,
}: {
  params: ParsedParam[];
  queryString: string;
  showDecoded: boolean;
  showRaw: boolean;
}) {
  const { t, locale } = useI18n();
  const orEmpty = (value: string) =>
    value || <span className="font-sans text-muted">{t('tool.urlParser.empty')}</span>;

  return (
    <Panel
      title={`${t('tool.urlParser.parameters')} (${formatNumber(params.length, locale)})`}
      contentClassName="overflow-auto"
      actions={
        <CopyButton
          size="sm"
          className="pointer-coarse:size-11"
          value={queryString}
          label={t('tool.urlParser.copyQueryString')}
          message={t('tool.urlParser.copiedQueryString')}
        />
      }
    >
      <table className="w-full text-left">
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th className="px-3 py-1.5 font-medium">{t('tool.urlParser.key')}</th>
            <th className="px-3 py-1.5 font-medium">{t('tool.urlParser.value')}</th>
            <th className="w-11 px-3 py-1.5">
              <span className="sr-only">{t('tool.urlParser.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {params.map((param, index) => (
            <tr key={`${param.key}-${index}`}>
              <td translate="no" className="min-w-20 px-3 py-1.5 font-mono break-all">
                {orEmpty(param.key)}
              </td>
              <td className="min-w-28 px-3 py-1.5">
                {showDecoded && (
                  <div translate="no" className="font-mono break-all">
                    {orEmpty(param.decodedValue)}
                  </div>
                )}
                {showRaw && (
                  <div className="font-mono text-xs break-all text-muted">
                    {t('tool.urlParser.raw')}: {orEmpty(param.rawValue)}
                  </div>
                )}
                {param.isEncoded && <Badge tone="info">{t('tool.urlParser.encoded')}</Badge>}
              </td>
              <td className="px-1.5 py-1 text-right">
                <CopyButton
                  size="sm"
                  value={showDecoded ? param.decodedValue : param.rawValue}
                  label={t('common.copyItem').replace(
                    '{name}',
                    () => param.key || t('tool.urlParser.value')
                  )}
                  message={t('tool.urlParser.copiedParameter').replace('{key}', () => param.key)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
