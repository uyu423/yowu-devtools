/**
 * HistorySidebar - Request history and favorites of API Tester
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, Pencil, Star, Trash2, X } from 'lucide-react';
import { HistoryDrawer, HistoryRow } from '@/components/common/HistoryDrawer';
import { Badge, type Tone } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Menu } from '@/components/ui/Menu';
import { MethodBadge } from '@/components/ui/MethodBadge';
import { useI18n } from '@/hooks/useI18nHooks';
import type { HistoryItem } from '../types';

interface HistorySidebarProps {
  history: HistoryItem[];
  favorites: Set<string>;
  onSelect: (item: HistoryItem) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  /** Keeps the favorites */
  onClear: () => void;
  onRename: (id: string, name: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const getStatusTone = (status: number): Tone => {
  if (status >= 500) return 'danger';
  if (status >= 400) return 'warning';
  if (status >= 300) return 'info';
  return status >= 200 ? 'success' : 'neutral';
};

/**
 * Extract path from URL for display
 */
const getUrlPath = (url: string): string => {
  try {
    const parsed = new URL(url);
    return parsed.pathname + parsed.search;
  } catch {
    return url;
  }
};

/**
 * Format timestamp to relative time
 */
const formatRelativeTime = (
  timestamp: number,
  t: (key: string) => string,
  locale: string
): string => {
  const now = Date.now();
  const diff = now - timestamp;
  const ago = (key: string, unit: number) =>
    t(`tool.apiTester.${key}`).replace('{n}', String(Math.floor(diff / unit)));

  if (diff < 60000) return t('tool.apiTester.justNow');
  if (diff < 3600000) return ago('minutesAgo', 60000);
  if (diff < 86400000) return ago('hoursAgo', 3600000);
  if (diff < 604800000) return ago('daysAgo', 86400000);

  return new Date(timestamp).toLocaleDateString(locale);
};

interface RenameFormProps {
  name: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}

const RenameForm = ({ name, onSave, onCancel }: RenameFormProps) => {
  const { t } = useI18n();
  const [value, setValue] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => inputRef.current?.focus(), []);

  return (
    <li className="flex items-center gap-1 border-b border-line py-2 last:border-b-0">
      <Input
        ref={inputRef}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={t('tool.apiTester.requestName')}
        aria-label={t('tool.apiTester.requestName')}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter') onSave(value);
          if (event.key === 'Escape') {
            // Ends only the renaming, the drawer stays open
            event.stopPropagation();
            onCancel();
          }
        }}
      />
      <IconButton
        icon={Check}
        label={t('common.save')}
        onClick={() => onSave(value)}
      />
      <IconButton icon={X} label={t('common.cancel')} onClick={onCancel} />
    </li>
  );
};

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  history,
  favorites,
  onSelect,
  onToggleFavorite,
  onDelete,
  onClear,
  onRename,
  isOpen,
  onToggle,
}) => {
  const { t, locale } = useI18n();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Filter history by search
  const filteredHistory = useMemo(() => {
    if (!searchTerm.trim()) return history;
    const lower = searchTerm.toLowerCase();
    return history.filter(
      (item) =>
        item.name?.toLowerCase().includes(lower) ||
        item.request.url.toLowerCase().includes(lower) ||
        item.request.method.toLowerCase().includes(lower)
    );
  }, [history, searchTerm]);

  // Separate favorites and regular history
  const favoriteItems = filteredHistory.filter((item) => favorites.has(item.id));
  const regularItems = filteredHistory.filter((item) => !favorites.has(item.id));
  const clearableCount = history.filter((item) => !favorites.has(item.id)).length;

  const endRename = () => {
    // The field with the focus is about to disappear
    listRef.current?.focus();
    setEditingId(null);
  };

  const renderItem = (item: HistoryItem) => {
    if (item.id === editingId) {
      return (
        <RenameForm
          key={item.id}
          name={item.name || ''}
          onCancel={endRename}
          onSave={(name) => {
            onRename(item.id, name);
            endRename();
          }}
        />
      );
    }

    const isFavorite = favorites.has(item.id);
    return (
      <HistoryRow
        key={item.id}
        onSelect={() => onSelect(item)}
        actions={
          <>
            <IconButton
              icon={Star}
              isFilled={isFavorite}
              label={
                isFavorite
                  ? t('sidebar.removeFromFavorites')
                  : t('sidebar.addToFavorites')
              }
              onClick={() => onToggleFavorite(item.id)}
            />
            <Menu
              label={t('common.moreActions')}
              items={[
                {
                  label: t('tool.apiTester.rename'),
                  icon: Pencil,
                  onSelect: () => setEditingId(item.id),
                },
                {
                  label: t('tool.apiTester.delete'),
                  icon: Trash2,
                  isDanger: true,
                  onSelect: () => {
                    // The menu button disappears together with the entry
                    listRef.current?.focus();
                    onDelete(item.id);
                  },
                },
              ]}
            />
          </>
        }
      >
        <span className="flex items-center gap-2">
          <MethodBadge method={item.request.method} />
          {!!item.response?.status && (
            <Badge tone={getStatusTone(item.response.status)}>
              {item.response.status}
            </Badge>
          )}
        </span>
        <span className="mt-1 block truncate">
          {item.name || getUrlPath(item.request.url)}
        </span>
        <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
          {item.response?.timingMs !== undefined && (
            <span>{item.response.timingMs}ms</span>
          )}
          <span className="flex items-center gap-1">
            <Clock aria-hidden className="size-3" />
            {formatRelativeTime(item.timestamp, t, locale)}
          </span>
        </span>
      </HistoryRow>
    );
  };

  return (
    <HistoryDrawer
      isOpen={isOpen}
      onToggle={onToggle}
      title={t('tool.apiTester.history')}
      count={history.length}
      showLabel={t('tool.apiTester.showHistory')}
      hideLabel={t('tool.apiTester.hideHistory')}
      searchLabel={t('tool.apiTester.searchHistory')}
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      clear={
        clearableCount > 0
          ? {
              label: t('tool.apiTester.clearHistory'),
              question: t('tool.apiTester.clearHistoryQuestion'),
              warning: t('tool.apiTester.clearHistoryWarning').replace(
                '{count}',
                String(clearableCount)
              ),
              onConfirm: onClear,
            }
          : undefined
      }
    >
      <div ref={listRef} tabIndex={-1} className="space-y-4 outline-hidden">
        {favoriteItems.length > 0 && (
          <section>
            <h3 className="text-sm font-semibold">
              {t('tool.apiTester.favorites')}
            </h3>
            <ul>{favoriteItems.map(renderItem)}</ul>
          </section>
        )}

        {regularItems.length > 0 && (
          <section>
            {favoriteItems.length > 0 && (
              <h3 className="text-sm font-semibold">
                {t('tool.apiTester.recent')}
              </h3>
            )}
            <ul>{regularItems.map(renderItem)}</ul>
          </section>
        )}

        {filteredHistory.length === 0 && (
          <EmptyState icon={Clock}>
            {searchTerm
              ? t('tool.apiTester.noMatchingRequests')
              : t('tool.apiTester.noHistory')}
          </EmptyState>
        )}
      </div>
    </HistoryDrawer>
  );
};

export default HistorySidebar;
