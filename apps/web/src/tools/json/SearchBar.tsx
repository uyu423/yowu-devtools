import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useI18n } from '@/hooks/useI18nHooks';
import { MAX_MATCHES } from '@/hooks/useTextSearch';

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
  const number = (value: number) => value.toLocaleString(locale);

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
    <div className="flex w-full max-w-sm flex-wrap items-center gap-1" role="search">
      <input
        type="text"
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
        className="h-9 min-w-0 flex-1 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-3 text-sm placeholder-gray-400 dark:placeholder-gray-500"
      />
      {([-1, 1] as const).map((step) => {
        const name = t(step === 1 ? 'tool.json.searchNext' : 'tool.json.searchPrevious');
        const Icon = step === 1 ? ChevronDown : ChevronUp;
        return (
          <button
            key={step}
            type="button"
            onClick={() => onMove(step)}
            disabled={count === 0}
            aria-label={name}
            title={name}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-gray-600 dark:text-gray-300 transition-colors enabled:hover:bg-gray-100 dark:enabled:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
      <p
        role="status"
        aria-atomic="true"
        className="w-full text-xs tabular-nums text-gray-500 dark:text-gray-400 empty:hidden"
      >
        {status}
      </p>
    </div>
  );
};
