import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatNumber } from '@/lib/format';
import type { Difference } from '../utils/comparison';

/** Two large responses can differ in every field: this many rows are added at once */
const ROWS_PER_STEP = 500;

const HEAD_CELL = 'px-3 py-2 text-left font-medium';
const CELL =
  'min-w-28 px-3 py-2 align-top font-mono text-xs [overflow-wrap:anywhere]';

/** Every field with a different value */
export function DifferenceTable({
  differences,
}: {
  differences: Difference[];
}) {
  const { t, locale } = useI18n();
  const [shown, setShown] = useState({ differences, count: ROWS_PER_STEP });
  // A new comparison starts with its first rows again
  const count =
    shown.differences === differences ? shown.count : ROWS_PER_STEP;
  const rest = differences.length - count;

  const renderValue = (text: string | undefined) =>
    text ?? (
      <span className="font-sans text-muted">{t('tool.apiDiff.missing')}</span>
    );

  return (
    <>
      <table
        aria-label={t('tool.apiDiff.comparison')}
        className="w-full text-sm"
      >
        <thead className="sticky top-0 bg-surface-muted text-xs text-muted">
          <tr>
            <th className={HEAD_CELL}>{t('tool.apiDiff.path')}</th>
            <th className={HEAD_CELL}>{t('tool.apiDiff.valueA')}</th>
            <th className={HEAD_CELL}>{t('tool.apiDiff.valueB')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {differences.slice(0, count).map(({ path, textA, textB }) => (
            <tr key={path}>
              <td className={CELL}>{path}</td>
              <td className={CELL}>{renderValue(textA)}</td>
              <td className={CELL}>{renderValue(textB)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rest > 0 && (
        <div className="p-3 text-center">
          <Button
            size="sm"
            onClick={() =>
              setShown({ differences, count: count + ROWS_PER_STEP })
            }
          >
            {t('common.moreItems').replace(
              '{count}',
              formatNumber(rest, locale)
            )}
          </Button>
        </div>
      )}
    </>
  );
}
