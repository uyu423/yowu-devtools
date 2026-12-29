/**
 * SummaryCards - Summary metrics cards (Total Requests, RPS, p95, Error Rate)
 */

import React from 'react';
import { Activity, Clock, AlertCircle, Zap, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/Tooltip';
import { useI18n } from '@/hooks/useI18nHooks';
import type { BurstTestResults } from '../types';
import { formatNumber, formatDuration } from '../types';

interface SummaryCardsProps {
  results: BurstTestResults | null;
}

interface CardProps {
  icon: React.ElementType;
  label: string;
  value: string;
  suffix?: string;
  color?: 'default' | 'success' | 'error';
  tooltip?: string;
}

/**
 * One, two or four cards per row, depending on the width of the column and not
 * of the window. The cards are laid out as two pairs, so that three cards never
 * leave a single one behind.
 */
const CardGrid: React.FC<{ children: [React.ReactNode, React.ReactNode] }> = ({ children }) => (
  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))] gap-4">
    {children.map((pair, index) => (
      <div key={index} className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-4">
        {pair}
      </div>
    ))}
  </div>
);

/** Smaller text for longer values */
const getFontSizeClass = (value: string): string => {
  const len = value.length;
  if (len <= 4) return 'text-2xl';   // e.g., "109", "5ms"
  if (len <= 6) return 'text-xl';    // e.g., "33,722", "0.0"
  if (len <= 8) return 'text-lg';    // e.g., "337.81", "1,234.56"
  if (len <= 10) return 'text-base'; // e.g., "12,345.67"
  return 'text-sm';                   // Very long values
};

const Card: React.FC<CardProps> = ({ icon: Icon, label, value, suffix, color = 'default', tooltip }) => {
  const colorClasses = {
    default: 'text-gray-900 dark:text-white',
    success: 'text-emerald-600 dark:text-emerald-400',
    error: 'text-red-600 dark:text-red-400',
  };

  const fontSizeClass = getFontSizeClass(value);

  return (
    <div className={cn(
      'p-4 rounded-xl',
      'bg-white dark:bg-gray-800',
      'border border-gray-200 dark:border-gray-700',
      'shadow-xs'
    )}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-2">
        <Icon className="w-4 h-4 text-gray-400 shrink-0" />
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider min-w-0 [overflow-wrap:anywhere]">
          {label}
        </span>
        {tooltip && (
          <Tooltip content={tooltip}>
            <HelpCircle className="w-3 h-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help shrink-0" />
          </Tooltip>
        )}
      </div>
      {/* The unit moves to the next line before a number has to break */}
      <div className="flex flex-wrap items-baseline gap-x-1">
        <span className={cn('font-bold min-w-0 [overflow-wrap:anywhere]', fontSizeClass, colorClasses[color])}>
          {value}
        </span>
        {suffix && (
          <span className="text-sm text-gray-500 dark:text-gray-400 shrink-0">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
};

export const SummaryCards: React.FC<SummaryCardsProps> = ({ results }) => {
  const { t } = useI18n();

  if (!results) {
    return (
      <CardGrid>
        <>
          <Card icon={Activity} label={t('tool.apiBurstTest.results.totalRequests')} value="—" />
          <Card icon={Zap} label={t('tool.apiBurstTest.results.rps')} value="—" suffix={t('tool.apiBurstTest.results.perSecond')} tooltip={t('tool.apiBurstTest.tooltip.rps')} />
        </>
        <>
          <Card icon={Clock} label={t('tool.apiBurstTest.results.p95Latency')} value="—" suffix="ms" tooltip={t('tool.apiBurstTest.tooltip.p95')} />
          <Card icon={AlertCircle} label={t('tool.apiBurstTest.results.errorRate')} value="—" suffix="%" tooltip={t('tool.apiBurstTest.tooltip.errorRate')} />
        </>
      </CardGrid>
    );
  }

  const errorRate = results.totalRequests > 0
    ? ((results.failedRequests / results.totalRequests) * 100).toFixed(1)
    : '0.0';

  const errorColor = parseFloat(errorRate) > 0 ? 'error' : 'success';

  return (
    <CardGrid>
      <>
        <Card
          icon={Activity}
          label={t('tool.apiBurstTest.results.totalRequests')}
          value={formatNumber(results.totalRequests)}
        />
        <Card
          icon={Zap}
          label={t('tool.apiBurstTest.results.rps')}
          value={results.rps.toFixed(2)}
          suffix={t('tool.apiBurstTest.results.perSecond')}
          tooltip={t('tool.apiBurstTest.tooltip.rps')}
        />
      </>
      <>
        <Card
          icon={Clock}
          label={t('tool.apiBurstTest.results.p95Latency')}
          value={formatDuration(results.latency.p95)}
          tooltip={t('tool.apiBurstTest.tooltip.p95')}
        />
        <Card
          icon={AlertCircle}
          label={t('tool.apiBurstTest.results.errorRate')}
          value={errorRate}
          suffix="%"
          color={errorColor}
          tooltip={t('tool.apiBurstTest.tooltip.errorRate')}
        />
      </>
    </CardGrid>
  );
};

export default SummaryCards;

