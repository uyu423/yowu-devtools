import { useI18n } from '@/hooks/useI18nHooks';
import { formatDecimals } from '@/lib/format';
import type { TimeSeriesPoint } from '../types';
import { ResultSection } from './ResultSection';

// The drawing is stretched to the width of the column
const WIDTH = 100;
const HEIGHT = 90;
const PADDING = 5;
const BASELINE = HEIGHT - PADDING;

/** For example "01:05" */
const formatTime = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
};

const METRICS = {
  rps: {
    titleKey: 'tool.apiBurstTest.graph.rps',
    unit: 'req/s',
    decimals: 0,
    getValue: (point: TimeSeriesPoint) => point.rps,
  },
  latency: {
    titleKey: 'tool.apiBurstTest.graph.latency',
    unit: 'ms',
    decimals: 1,
    getValue: (point: TimeSeriesPoint) => point.avgLatencyMs,
  },
};

interface TimeSeriesChartProps {
  data: TimeSeriesPoint[];
  metric: keyof typeof METRICS;
}

/** Line with one point per second */
export function TimeSeriesChart({ data, metric }: TimeSeriesChartProps) {
  const { t, locale } = useI18n();
  const { titleKey, unit, decimals, getValue } = METRICS[metric];

  // Seconds without an answer have no latency
  const measured = data.flatMap((point) => {
    const value = getValue(point);
    return value === null ? [] : [{ time: point.timestamp, value }];
  });
  if (measured.length === 0) {
    return (
      <ResultSection title={t(titleKey)}>
        <p className="text-muted">{t('tool.apiBurstTest.results.noData')}</p>
      </ResultSection>
    );
  }

  // At least 1, to avoid a division by zero
  const max = Math.max(...measured.map(({ value }) => value), 1);
  const points = measured.map(({ value }, index) => ({
    x:
      PADDING +
      (index / Math.max(measured.length - 1, 1)) * (WIDTH - PADDING * 2),
    y: BASELINE - (value / max) * (BASELINE - PADDING),
  }));
  const line = points.map(({ x, y }) => `${x},${y}`).join(' ');
  const maxText = `${t('common.max')}: ${formatDecimals(max, locale, decimals)}${unit}`;

  const labels = [measured[0], measured[measured.length - 1]];
  if (measured.length > 2) {
    labels.splice(1, 0, measured[Math.floor(measured.length / 2)]);
  }

  return (
    <ResultSection title={t(titleKey)}>
      <p className="text-xs text-muted tabular-nums">{maxText}</p>
      <svg
        role="img"
        aria-label={`${t(titleKey)}, ${maxText}`}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-24 w-full text-accent"
      >
        {[BASELINE, (BASELINE + PADDING) / 2].map((y) => (
          <line
            key={y}
            x1={0}
            x2={WIDTH}
            y1={y}
            y2={y}
            className="stroke-line"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <polygon
          points={`${PADDING},${BASELINE} ${line} ${WIDTH - PADDING},${BASELINE}`}
          fill="currentColor"
          fillOpacity="0.1"
        />
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {/* Lines without a length: circles would be stretched with the drawing */}
        {points.length <= 20 &&
          points.map(({ x, y }) => (
            <path
              key={x}
              d={`M${x} ${y}h0`}
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
      </svg>
      <div className="flex justify-between text-xs text-muted tabular-nums">
        {labels.map(({ time }, index) => (
          <span key={index}>{formatTime(time)}</span>
        ))}
      </div>
    </ResultSection>
  );
}
