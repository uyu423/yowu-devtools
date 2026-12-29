import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  ChevronUp,
  GitCompare,
  type LucideIcon,
} from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Panel } from '@/components/common/Panel';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Spinner } from '@/components/ui/Spinner';
import { useI18n } from '@/hooks/useI18nHooks';
import { describeWorkerError } from '@/hooks/useWebWorker';
import { formatNumber } from '@/lib/format';
import { buildLocalePath } from '@/lib/i18nUtils';
import { safeLocalStorage } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import type { Responses } from '../hooks/useApiDiffExecutor';
import type { ComparisonState } from '../hooks/useComparison';
import { DifferenceTable } from './DifferenceTable';

/** Height of the content in pixels */
const MIN_HEIGHT = 100;
const MAX_HEIGHT = 600;
const DEFAULT_HEIGHT = 230;
const KEYBOARD_STEP = 20;
const BUTTON_STEP = 60;

const HEIGHT_KEY = STORAGE_KEYS.apiDiff.diffTableHeight;

const clampHeight = (height: number) =>
  Math.min(Math.max(height, MIN_HEIGHT), MAX_HEIGHT);

const readHeight = () => {
  const height = parseInt(safeLocalStorage.read(HEIGHT_KEY) ?? '', 10);
  return Number.isNaN(height) ? DEFAULT_HEIGHT : clampHeight(height);
};

interface ComparisonPanelProps extends ComparisonState {
  responses: Responses | null;
  /** The requests are running */
  isLoading: boolean;
}

/** Result of the comparison. Its height is the same in every state, so that the page stays. */
export function ComparisonPanel({
  responses,
  isLoading,
  comparison,
  isComparing,
  error,
}: ComparisonPanelProps) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(true);
  const [height, setHeight] = useState(readHeight);
  const dragRef = useRef<{ y: number; height: number } | null>(null);

  const resizeTo = (next: number) => {
    setHeight(clampHeight(next));
    safeLocalStorage.write(HEIGHT_KEY, String(clampHeight(next)));
  };
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { y: event.clientY, height };
  };
  const drag = (event: PointerEvent) => {
    const start = dragRef.current;
    if (start) setHeight(clampHeight(start.height + event.clientY - start.y));
  };
  const endDrag = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    resizeTo(height);
  };
  const resizeByKey = (event: KeyboardEvent) => {
    const heights: Record<string, number> = {
      ArrowUp: height - KEYBOARD_STEP,
      ArrowDown: height + KEYBOARD_STEP,
      Home: MIN_HEIGHT,
      End: MAX_HEIGHT,
    };
    if (!(event.key in heights)) return;
    event.preventDefault();
    resizeTo(heights[event.key]);
  };

  // Not a tab stop: the resize handle itself takes the arrow keys
  const renderResizeButton = (
    label: string,
    icon: LucideIcon,
    step: number,
    limit: number
  ) => (
    <IconButton
      icon={icon}
      label={label}
      size="sm"
      tabIndex={-1}
      onClick={() => resizeTo(height + step)}
      disabled={height === limit}
    />
  );

  const { responseA, responseB } = responses ?? {};
  const isStatusSame = responseA?.status === responseB?.status;
  const isSame = comparison !== null && comparison.isSame && isStatusSame;
  const count = comparison?.differences.length ?? 0;
  const hasBody = !!(responseA?.rawBody || responseB?.rawBody);

  const openTextDiff = () =>
    navigate(buildLocalePath(locale, '/diff'), {
      state: {
        left: comparison?.bodyA?.text ?? responseA?.rawBody ?? '',
        right: comparison?.bodyB?.text ?? responseB?.rawBody ?? '',
      },
    });

  const renderContent = () => {
    if (isLoading || isComparing) {
      return <Spinner label={t('common.processing')} className="h-full" />;
    }
    if (error) {
      return (
        <ErrorBanner
          message={describeWorkerError(error, t)!}
          className="m-3"
        />
      );
    }
    if (!comparison) {
      return (
        <EmptyState icon={GitCompare} className="h-full">
          {t('tool.apiDiff.nothingToCompare')}
        </EmptyState>
      );
    }
    if (count > 0) {
      return <DifferenceTable differences={comparison.differences} />;
    }
    if (isSame) {
      return (
        <EmptyState icon={Check} className="h-full">
          {t('tool.apiDiff.noFieldDiffers')}
        </EmptyState>
      );
    }
    return (
      <EmptyState className="h-full">
        {comparison.isSame
          ? t('tool.apiDiff.onlyStatusDiffers')
          : t('tool.apiDiff.bodyMissing')}
      </EmptyState>
    );
  };

  return (
    <Panel
      title={t('tool.apiDiff.comparison')}
      summary={
        // Always there, so that a new result is announced
        <div
          role="status"
          className="flex min-w-0 flex-wrap items-center gap-2 py-1"
        >
          {comparison && (
            <>
              <Badge tone={isSame ? 'success' : 'warning'}>
                {isSame
                  ? t('tool.apiDiff.responsesIdentical')
                  : t('tool.apiDiff.responsesDifferent')}
              </Badge>
              {count > 0 && <Badge>{formatNumber(count, locale)}</Badge>}
              <span className="text-xs text-muted tabular-nums">
                {isStatusSame
                  ? responseA?.status
                  : `${responseA?.status ?? '?'} / ${responseB?.status ?? '?'}`}
              </span>
            </>
          )}
        </div>
      }
      actions={
        <>
          {!isComparing && hasBody && (
            <Button size="sm" onClick={openTextDiff}>
              {t('tool.apiDiff.compareInTextDiff')}
            </Button>
          )}
          {isOpen && (
            <>
              {renderResizeButton(
                t('tool.apiDiff.tableShorter'),
                ChevronUp,
                -BUTTON_STEP,
                MIN_HEIGHT
              )}
              {renderResizeButton(
                t('tool.apiDiff.tableTaller'),
                ChevronDown,
                BUTTON_STEP,
                MAX_HEIGHT
              )}
            </>
          )}
          <Button
            size="sm"
            variant="ghost"
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
          >
            {t('common.details')}
          </Button>
        </>
      }
      contentClassName="relative"
    >
      {isOpen && (
        <>
          <div className="overflow-auto" style={{ height }}>
            {renderContent()}
          </div>
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="horizontal"
            aria-label={t('tool.apiDiff.resizeTable')}
            aria-valuenow={Math.round(height)}
            aria-valuemin={MIN_HEIGHT}
            aria-valuemax={MAX_HEIGHT}
            title={t('common.dragToResize')}
            onKeyDown={resizeByKey}
            onPointerDown={startDrag}
            onPointerMove={drag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`group flex h-3 cursor-row-resize touch-none items-center justify-center rounded-b-lg border-t border-line select-none hover:bg-surface-selected ${FOCUS_RING_INSET}`}
          >
            <div className="h-1 w-16 rounded-full bg-control group-hover:bg-accent" />
          </div>
        </>
      )}
    </Panel>
  );
}
