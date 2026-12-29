import { Check } from 'lucide-react';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatNumber, formatPercent } from '@/lib/format';
import type { ErrorBreakdown } from '../types';
import { ResultSection } from './ResultSection';

const TYPES: readonly (keyof ErrorBreakdown)[] = [
  'timeout',
  'cors',
  'network',
  'aborted',
  'http4xx',
  'http5xx',
];

const NUMBER = 'py-1.5 pl-3 text-right tabular-nums';

interface ErrorsTableProps {
  errors: ErrorBreakdown;
  totalRequests: number;
}

/** Failed requests by reason */
export function ErrorsTable({ errors, totalRequests }: ErrorsTableProps) {
  const { t, locale } = useI18n();
  const rows = TYPES.filter((type) => errors[type] > 0);
  const total = rows.reduce((sum, type) => sum + errors[type], 0);
  const cells = (count: number) => (
    <>
      <td className={NUMBER}>{formatNumber(count, locale)}</td>
      <td className={NUMBER}>
        {formatPercent(count, totalRequests, locale, 2)}
      </td>
    </>
  );

  return (
    <ResultSection title={t('tool.apiBurstTest.results.errors')}>
      {total === 0 ? (
        <p className="flex items-center gap-1 text-success-text">
          <Check aria-hidden className="size-4 shrink-0" />
          {t('tool.apiBurstTest.results.noErrors')}
        </p>
      ) : (
        <table className="w-full">
          <thead className="text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="py-1.5 text-left font-medium">
                {t('tool.apiBurstTest.errors.type')}
              </th>
              <th scope="col" className={`${NUMBER} font-medium`}>
                {t('tool.apiBurstTest.errors.count')}
              </th>
              <th scope="col" className={`${NUMBER} font-medium`}>
                {t('tool.apiBurstTest.errors.percentage')}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((type) => (
              <tr key={type} className="border-b border-line">
                <td className="py-1.5">
                  {t(`tool.apiBurstTest.errors.${type}`)}
                </td>
                {cells(errors[type])}
              </tr>
            ))}
          </tbody>
          <tfoot className="font-semibold">
            <tr>
              <td className="py-1.5">{t('tool.apiBurstTest.errors.total')}</td>
              {cells(total)}
            </tr>
          </tfoot>
        </table>
      )}
    </ResultSection>
  );
}
