import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';
import { MAX_MATCHES } from '@/hooks/useTextSearch';
import { formatNumber } from '@/lib/format';

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  /** Current match from 1, or 0 */
  position: number;
  count: number;
  isSearching: boolean;
  onMove: (step: 1 | -1) => void;
}

/** Search in the result. The search of the browser only finds the rendered rows. */
export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onQueryChange,
  position,
  count,
  isSearching,
  onMove,
}) => {
  const { t, locale } = useI18n();
  const label = t('tool.json.searchPlaceholder');
  const number = (value: number) => formatNumber(value, locale);

  let status = '';
  if (query.trim() && !isSearching) {
    status =
      count === 0
        ? t('tool.json.searchNoMatch')
        : t('tool.json.searchPosition')
            .replace('{position}', number(position))
            .replace('{count}', number(count) + (count === MAX_MATCHES ? '+' : ''));
  }

  return (
    <div className="flex flex-wrap items-center gap-1" role="search">
      <Input
        size="sm"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          // Enter also confirms the characters of an input method, such as Hangul
          if (event.key !== 'Enter' || event.nativeEvent.isComposing || count === 0) return;
          event.preventDefault();
          onMove(event.shiftKey ? -1 : 1);
        }}
        placeholder={label}
        aria-label={label}
        isCode
        inputMode="search"
        enterKeyHint="search"
        className="w-auto flex-1"
      />
      {([-1, 1] as const).map((step) => (
        <IconButton
          key={step}
          icon={step === 1 ? ChevronDown : ChevronUp}
          label={t(step === 1 ? 'tool.json.searchNext' : 'tool.json.searchPrevious')}
          size="sm"
          onClick={() => onMove(step)}
          disabled={count === 0}
        />
      ))}
      <p
        role="status"
        aria-atomic="true"
        className="text-xs text-muted tabular-nums empty:hidden"
      >
        {status}
      </p>
    </div>
  );
};
