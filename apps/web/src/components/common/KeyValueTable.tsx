import { AlertTriangle, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { FOCUS_RING } from '@/components/ui/controlStyles';
import { CopyButton } from '@/components/ui/CopyButton';
import { useI18n } from '@/hooks/useI18nHooks';
import { isJsonDocument } from '@/lib/isJsonDocument';
import { cn } from '@/lib/utils';
import { OpenInJsonButton } from './OpenInJsonButton';

export interface KeyValueRow {
  key: string;
  value: string;
  /** Short words after the key, such as "File" or "disabled" */
  note?: string;
  /** Stands in place of the value, which then cannot be copied */
  warning?: string;
}

interface KeyValueTableProps {
  rows: KeyValueRow[];
  /** Name of the table for screen readers */
  label: string;
  /** Name of the first column. Default: "Key". */
  keyLabel?: string;
  /** Text that the button of a row copies. Without it the rows have no buttons. */
  formatRow?: (row: KeyValueRow) => string;
  /** Text of the toast, with {key} for the key of the row */
  copyMessage?: string;
}

const isWebAddress = (value: string) => /^\s*https?:\/\/\S+\s*$/i.test(value);

const HEAD_CELL = 'px-3 py-2 text-left font-medium';

/** Names and values that the user reads and copies. It scrolls sideways inside its panel. */
export function KeyValueTable({
  rows,
  label,
  keyLabel,
  formatRow,
  copyMessage,
}: KeyValueTableProps) {
  const { t } = useI18n();
  const empty = <span className="text-muted">{t('common.keyValue.empty')}</span>;

  const renderValue = ({ value, warning }: KeyValueRow) => {
    if (warning) {
      return (
        <span className="flex items-start gap-2 text-warning-text">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
          {warning}
        </span>
      );
    }
    if (isWebAddress(value)) {
      return (
        <a
          href={value.trim()}
          target="_blank"
          rel="noopener noreferrer"
          className={cn('rounded-sm text-link hover:underline', FOCUS_RING)}
        >
          {value}
          <ExternalLink aria-hidden className="ml-1 inline size-3" />
        </a>
      );
    }
    return value || empty;
  };

  return (
    <div className="overflow-x-auto">
      <table aria-label={label} className="w-full text-sm">
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th className={HEAD_CELL}>{keyLabel ?? t('common.keyValue.key')}</th>
            <th className={HEAD_CELL}>{t('common.keyValue.value')}</th>
            {formatRow && (
              <th className={cn(HEAD_CELL, 'w-px')}>
                <span className="sr-only">{t('common.actions')}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, index) => (
            <tr key={index}>
              <td className="min-w-24 px-3 py-2 align-top font-mono [overflow-wrap:anywhere]">
                <span translate="no">{row.key || empty}</span>
                {row.note && <Badge className="ml-2 font-sans">{row.note}</Badge>}
              </td>
              <td
                translate="no"
                className="min-w-32 px-3 py-2 align-top font-mono [overflow-wrap:anywhere]"
              >
                {renderValue(row)}
              </td>
              {formatRow && (
                <td className="px-2 py-1 align-top">
                  {!row.warning && (
                    <div className="flex items-center justify-end gap-1">
                      {isJsonDocument(row.value) && (
                        <OpenInJsonButton isShort value={row.value} />
                      )}
                      <CopyButton
                        size="sm"
                        value={formatRow(row)}
                        label={t('common.copyItem').replace('{name}', () => row.key)}
                        message={copyMessage?.replace('{key}', () => row.key)}
                      />
                    </div>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
