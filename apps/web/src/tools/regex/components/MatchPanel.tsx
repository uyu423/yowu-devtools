import { Panel } from '@/components/common/Panel';
import { FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { FoundMatch, Group } from '../search';

/**
 * Characters shown of a match or group. A list with 1000 times a text of several
 * megabytes would freeze the page; the editor marks the whole match.
 */
const MAX_SHOWN_LENGTH = 2000;

function shorten(value: string) {
  return value.length > MAX_SHOWN_LENGTH
    ? `${value.slice(0, MAX_SHOWN_LENGTH)}…`
    : value;
}

const readGroup = (group: Group, text: string) =>
  shorten(Array.isArray(group) ? text.slice(...group) : (group ?? ''));

interface MatchRowProps {
  match: FoundMatch;
  number: number;
  text: string;
  isSelected: boolean;
  isDisabled: boolean;
  onSelect: () => void;
}

function MatchRow({
  match: { index, length, groups, namedGroups },
  number,
  text,
  isSelected,
  isDisabled,
  onSelect,
}: MatchRowProps) {
  const { t } = useI18n();
  const groupTexts = groups.flatMap((group, i) =>
    group === undefined ? [] : `$${i + 1}=${readGroup(group, text)}`
  );
  const namedTexts = namedGroups.map(
    ([name, group]) => `$${name}=${readGroup(group, text)}`
  );
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      disabled={isDisabled}
      onClick={onSelect}
      className={cn(
        'block w-full cursor-pointer border-b border-line p-2 text-left transition-colors duration-150 disabled:cursor-default disabled:opacity-50',
        FOCUS_RING_INSET,
        isSelected ? 'bg-surface-selected' : 'enabled:hover:bg-surface-hover'
      )}
    >
      {/* Position and length are values for code: without separators */}
      <span className="mb-1 block text-xs text-muted tabular-nums">
        {t('tool.regex.matchInfo')
          .replace('{n}', String(number))
          .replace('{index}', String(index))
          .replace('{length}', String(length))}
      </span>
      <span
        translate="no"
        className="block font-mono text-sm break-all text-foreground"
      >
        {readGroup([index, index + length], text)}
      </span>
      {groupTexts.length > 0 && (
        <span className="mt-1 block text-xs text-muted [overflow-wrap:anywhere]">
          {t('tool.regex.groups')}: {groupTexts.join(', ')}
        </span>
      )}
      {namedTexts.length > 0 && (
        <span className="mt-1 block text-xs text-muted [overflow-wrap:anywhere]">
          {t('tool.regex.namedGroups')}: {namedTexts.join(', ')}
        </span>
      )}
    </button>
  );
}

interface MatchPanelProps {
  matches: FoundMatch[];
  /** The text in which they were found */
  text: string;
  /**
   * The matches belong to an older input. They stay visible, so that the list does
   * not flicker while typing, but without a count and as disabled controls.
   */
  isOutdated: boolean;
  isProcessing: boolean;
  selectedIndex: number | undefined;
  onSelect: (index: number) => void;
}

export function MatchPanel({
  matches,
  text,
  isOutdated,
  isProcessing,
  selectedIndex,
  onSelect,
}: MatchPanelProps) {
  const { t, locale } = useI18n();
  return (
    <Panel
      title={
        matches.length > 0 && !isOutdated
          ? `${t('tool.regex.matches')} (${formatNumber(matches.length, locale)})`
          : t('tool.regex.matches')
      }
      summary={
        <span role="status" className="text-xs text-muted">
          {isProcessing && t('common.processing')}
        </span>
      }
      className="min-h-0 flex-1"
      contentClassName="overflow-y-auto"
    >
      {matches.map((match, index) => (
        <MatchRow
          key={index}
          match={match}
          number={index + 1}
          text={text}
          isSelected={selectedIndex === index}
          isDisabled={isOutdated}
          onSelect={() => onSelect(index)}
        />
      ))}
      {matches.length === 0 && !isOutdated && (
        <EmptyState className="h-full">{t('tool.regex.noMatches')}</EmptyState>
      )}
    </Panel>
  );
}
