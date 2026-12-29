/**
 * HistorySidebar - Request history of API Response Diff
 */

import React, { useMemo, useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { HistoryDrawer, HistoryRow } from '@/components/common/HistoryDrawer';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { MethodBadge } from '@/components/ui/MethodBadge';
import { useI18n } from '@/hooks/useI18nHooks';
import type { HistoryItem } from '../types';

interface HistorySidebarProps {
  items: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  isOpen: boolean;
  onToggle: () => void;
}

const formatDate = (ts: number, t: (key: string) => string): string => {
  const now = Date.now();
  const diff = now - ts;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return t('tool.apiDiff.history.justNow');
  if (minutes < 60) return t('tool.apiDiff.history.minutesAgo').replace('{count}', String(minutes));
  if (hours < 24) return t('tool.apiDiff.history.hoursAgo').replace('{count}', String(hours));
  if (days < 7) return t('tool.apiDiff.history.daysAgo').replace('{count}', String(days));
  return new Date(ts).toLocaleDateString();
};

/** The name of an entry is "GET /path", or something else in old entries */
const splitName = (name: string) => {
  const [, method, path] = /^(GET|POST|PUT|PATCH|DELETE) (.*)$/s.exec(name) ?? [];
  return { method, path: path ?? name };
};

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  items,
  onSelect,
  onDelete,
  onClearAll,
  isOpen,
  onToggle,
}) => {
  const { t } = useI18n();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredItems = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return items.filter((item) => item.name.toLowerCase().includes(term));
  }, [items, searchTerm]);

  return (
    <HistoryDrawer
      isOpen={isOpen}
      onToggle={onToggle}
      title={t('tool.apiDiff.history.title')}
      count={items.length}
      showLabel={t('tool.apiDiff.history.show')}
      hideLabel={t('tool.apiDiff.history.hide')}
      searchLabel={t('tool.apiDiff.history.search')}
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      clear={
        items.length > 0
          ? {
              label: t('tool.apiDiff.history.clearAll'),
              question: t('tool.apiDiff.history.clearQuestion'),
              warning: t('tool.apiDiff.history.clearWarning').replace(
                '{count}',
                String(items.length)
              ),
              onConfirm: onClearAll,
            }
          : undefined
      }
    >
      {filteredItems.length === 0 ? (
        <EmptyState icon={Clock}>
          {searchTerm
            ? t('tool.apiDiff.history.noMatch')
            : t('tool.apiDiff.history.empty')}
        </EmptyState>
      ) : (
        <ul>
          {filteredItems.map((item) => {
            const { method, path } = splitName(item.name);
            return (
              <HistoryRow
                key={item.id}
                onSelect={() => onSelect(item)}
                actions={
                  <IconButton
                    icon={Trash2}
                    label={t('tool.apiDiff.history.delete')}
                    onClick={() => onDelete(item.id)}
                  />
                }
              >
                <span className="flex items-center gap-2">
                  {method && <MethodBadge method={method} />}
                  <span className="truncate font-mono">{path}</span>
                </span>
                <span className="mt-0.5 block text-xs text-muted">
                  {formatDate(item.ts, t)}
                </span>
              </HistoryRow>
            );
          })}
        </ul>
      )}
    </HistoryDrawer>
  );
};

export default HistorySidebar;
