import { useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/hooks/useI18nHooks';
import { getToolById } from '@/tools';

interface StoredItem {
  key: string;
  value: string;
  size: number;
}

interface StorageGroup {
  id: string;
  label: string;
  items: StoredItem[];
}

interface Deletion {
  message: string;
  confirmLabel: string;
  keys: string[];
}

interface StorageManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PREFIX = 'yowu-devtools:';
const VALUE_PREVIEW_LIMIT = 400;

const formatSize = (size: number) => {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (size >= 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${size} B`;
};

const getTotalSize = (items: StoredItem[]) =>
  formatSize(items.reduce((sum, item) => sum + item.size, 0));

const readStorage = (): StoredItem[] => {
  const items: StoredItem[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const value = localStorage.getItem(key) ?? '';
    items.push({ key, value, size: new Blob([value]).size });
  }
  return items.sort((a, b) => a.key.localeCompare(b.key));
};

/** `common`, `share`, `legacy` or `tool:<id>` */
const getGroupId = (key: string) => {
  if (!key.startsWith(PREFIX)) return 'legacy';
  const root = key.slice(PREFIX.length).split(':')[0];
  return root === 'common' || root === 'share' ? root : `tool:${root}`;
};

/** Shown in this order, then the tools by name */
const FIXED_GROUPS = ['common', 'share', 'legacy'];
const getRank = (groupId: string) => {
  const index = FIXED_GROUPS.indexOf(groupId);
  return index < 0 ? FIXED_GROUPS.length : index;
};

export const StorageManagerModal = ({
  isOpen,
  onClose,
}: StorageManagerModalProps) =>
  isOpen ? <OpenStorageManager onClose={onClose} /> : null;

/** Mounted only while open, so every opening reads the storage and shows all menus */
function OpenStorageManager({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [items, setItems] = useState(readStorage);
  const refresh = () => setItems(readStorage());
  const [filter, setFilter] = useState('all');
  const [deletion, setDeletion] = useState<Deletion | null>(null);

  const getGroupLabel = (groupId: string) => {
    if (groupId === 'common') return t('sidebar.storageGroupCommon');
    if (groupId === 'share') return t('sidebar.storageGroupShared');
    if (groupId === 'legacy') return t('sidebar.storageGroupLegacy');
    const toolId =
      groupId.slice('tool:'.length) || t('sidebar.storageMenuUnknown');
    const name = getToolById(toolId)?.title ?? toolId;
    return t('sidebar.storageGroupTool').replace('{tool}', () => name);
  };

  const groups = [...new Set(items.map(({ key }) => getGroupId(key)))]
    .map(
      (id): StorageGroup => ({
        id,
        label: getGroupLabel(id),
        items: items.filter(({ key }) => getGroupId(key) === id),
      })
    )
    .sort(
      (a, b) =>
        getRank(a.id) - getRank(b.id) || a.label.localeCompare(b.label)
    );

  // The chosen group disappears when its last entry is deleted
  const activeFilter = groups.some(({ id }) => id === filter) ? filter : 'all';
  const shownGroups =
    activeFilter === 'all'
      ? groups
      : groups.filter(({ id }) => id === activeFilter);
  const shownItems = shownGroups.flatMap((group) => group.items);

  const askToDeleteKey = (key: string) =>
    setDeletion({
      message: t('sidebar.storageDeleteKeyConfirm').replace('{key}', () => key),
      confirmLabel: t('sidebar.storageDeleteKey'),
      keys: [key],
    });

  const askToDeleteGroup = (group: StorageGroup) =>
    setDeletion({
      message: t('sidebar.storageDeleteMenuConfirm')
        .replace('{count}', String(group.items.length))
        .replace('{menu}', () => group.label),
      confirmLabel: t('sidebar.storageDeleteMenu'),
      keys: group.items.map(({ key }) => key),
    });

  const confirmDeletion = () => {
    deletion?.keys.forEach((key) => localStorage.removeItem(key));
    setDeletion(null);
    refresh();
  };

  return (
    <>
      <Dialog
        isOpen
        onClose={onClose}
        size="lg"
        title={t('sidebar.storageManager')}
        description={t('sidebar.storageManagerDescription')}
        headerActions={
          <IconButton
            icon={RefreshCw}
            label={t('sidebar.storageRefresh')}
            onClick={refresh}
          />
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Select
              label={t('sidebar.storageMenuLabel')}
              value={activeFilter}
              onChange={setFilter}
              className="min-w-60"
              options={[
                { value: 'all', label: t('sidebar.storageMenuAll') },
                ...groups.map(({ id, label }) => ({ value: id, label })),
              ]}
              size="md"
            />
            <p className="text-sm text-muted">
              {t('sidebar.storageSummary')
                .replace('{count}', String(shownItems.length))
                .replace('{size}', getTotalSize(shownItems))}
            </p>
          </div>

          {shownGroups.length === 0 && (
            <EmptyState>{t('sidebar.storageNoData')}</EmptyState>
          )}
          {shownGroups.map((group) => (
            <div
              key={group.id}
              className="overflow-hidden rounded-lg border border-line"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-muted px-3 py-2">
                <div className="flex min-w-0 flex-col">
                  <span className="text-sm font-semibold break-words">
                    {group.label}
                  </span>
                  <span className="text-xs text-muted">
                    {group.items.length} · {getTotalSize(group.items)}
                  </span>
                </div>
                <Button
                  size="sm"
                  icon={Trash2}
                  onClick={() => askToDeleteGroup(group)}
                >
                  {t('sidebar.storageDeleteMenu')}
                </Button>
              </div>
              <div className="divide-y divide-line">
                {group.items.map(({ key, value, size }) => (
                  <div
                    key={key}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 px-3 py-2"
                  >
                    <div className="space-y-1">
                      <div className="font-mono text-xs break-all">{key}</div>
                      <pre className="max-h-24 overflow-auto rounded-sm bg-surface-muted p-2 text-xs break-words whitespace-pre-wrap">
                        {value
                          ? `${value.slice(0, VALUE_PREVIEW_LIMIT)}${
                              value.length > VALUE_PREVIEW_LIMIT ? '…' : ''
                            }`
                          : t('sidebar.storageEmptyValue')}
                      </pre>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <IconButton
                        size="sm"
                        icon={Trash2}
                        label={t('sidebar.storageDeleteKey')}
                        onClick={() => askToDeleteKey(key)}
                      />
                      <span className="text-xs text-muted">
                        {formatSize(size)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Dialog>
      <ConfirmDialog
        isOpen={deletion !== null}
        title={t('sidebar.storageDeleteQuestion')}
        message={deletion?.message ?? ''}
        confirmLabel={deletion?.confirmLabel ?? ''}
        onConfirm={confirmDeletion}
        onCancel={() => setDeletion(null)}
      />
    </>
  );
}
