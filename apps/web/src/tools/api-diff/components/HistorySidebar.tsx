import { useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { HistoryDrawer, HistoryRow } from '@/components/common/HistoryDrawer';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { MethodBadge } from '@/components/ui/MethodBadge';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatAge } from '@/lib/format';
import type { HistoryItem } from '../types';

interface HistorySidebarProps {
  items: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  isOpen: boolean;
  onToggle: () => void;
}

/** The name of an entry is "GET /path", or something else in old entries */
const splitName = (name: string) => {
  const [, method, path] =
    /^(GET|POST|PUT|PATCH|DELETE) (.*)$/s.exec(name) ?? [];
  return { method, path: path ?? name };
};

/** Earlier requests */
export function HistorySidebar({
  items,
  onSelect,
  onDelete,
  onClearAll,
  isOpen,
  onToggle,
}: HistorySidebarProps) {
  const { t, locale } = useI18n();
  const [searchTerm, setSearchTerm] = useState('');

  const term = searchTerm.toLowerCase();
  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(term)
  );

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
                  <span className="truncate font-mono" title={path}>
                    {path}
                  </span>
                </span>
                <span className="mt-0.5 block text-xs text-muted">
                  {formatAge(item.ts, locale)}
                </span>
              </HistoryRow>
            );
          })}
        </ul>
      )}
    </HistoryDrawer>
  );
}
