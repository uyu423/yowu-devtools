import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Star, X } from 'lucide-react';
import { BetaBadge } from '@/components/ui/BetaBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { useDialog } from '@/components/ui/useDialog';
import { useFavorites } from '@/hooks/useFavorites';
import { useI18n } from '@/hooks/useI18nHooks';
import { usePersonalTools } from '@/hooks/usePersonalTools';
import { buildLocalePath } from '@/lib/i18nUtils';
import { getScrollBehavior } from '@/lib/motion';
import { preloadOnIntent } from '@/lib/toolLoader';
import { searchTools } from '@/lib/toolSearch';
import { cn } from '@/lib/utils';
import { getToolI18nKey, tools } from '@/tools';
import { groupTools } from '@/tools/categories';
import type { ToolDefinition } from '@/tools/types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

const KEY = 'rounded-sm border border-line bg-surface px-1 font-sans';

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  return isOpen ? <OpenCommandPalette onClose={onClose} /> : null;
}

/** Mounted only while open, so every opening starts with a fresh state */
function OpenCommandPalette({ onClose }: Pick<CommandPaletteProps, 'onClose'>) {
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const { toggleFavorite, isFavorite } = useFavorites();
  const personal = usePersonalTools();
  const [query, setQuery] = useState('');
  const [chosenId, setChosenId] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dialogRef = useDialog(true, onClose, inputRef);
  const id = useId();
  const optionId = (toolId: string) => `${id}-${toolId}`;

  const results = searchTools(query, t);
  const byCategory = (list: typeof results) =>
    groupTools(list).map((group) => ({
      title: t(`toolCategory.${group.category}`),
      tools: group.tools,
    }));
  // Every tool once. With a search, the best match and its group come first.
  const personalTools = personal.flatMap((list) => list.tools);
  const rank = (tool: ToolDefinition) => results.indexOf(tool);
  const groups = query.trim()
    ? byCategory(results)
        .map(({ title, tools }) => ({
          title,
          tools: tools.sort((a, b) => rank(a) - rank(b)),
        }))
        .sort((a, b) => rank(a.tools[0]) - rank(b.tools[0]))
    : [
        ...personal.map((list) => ({
          title: t(list.labelKey),
          tools: list.tools,
        })),
        ...byCategory(tools.filter((tool) => !personalTools.includes(tool))),
      ];
  const options = groups.flatMap((group) => group.tools);
  const active = options.find((tool) => tool.id === chosenId) ?? options.at(0);

  // The focus stays in the field, so the browser does not scroll to the option
  useEffect(() => {
    if (!chosenId) return;
    listRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest', behavior: getScrollBehavior() });
  }, [chosenId]);

  // Escape and Tab are handled by useDialog
  const handleKeyDown = (event: KeyboardEvent) => {
    // The key belongs to an input method that is still composing text
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (!active) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      const next = options[options.indexOf(active) + step];
      if (next) setChosenId(next.id);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      navigate(buildLocalePath(locale, active.path));
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-safe-4 md:pt-[10dvh]"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('toolSearch.label')}
        tabIndex={-1}
        className="flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-line bg-surface text-foreground shadow-xl outline-hidden md:max-h-[70dvh]"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-line p-3">
          <Input
            ref={inputRef}
            role="combobox"
            aria-label={t('toolSearch.label')}
            aria-autocomplete="list"
            aria-expanded={options.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={active && optionId(active.id)}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setChosenId(undefined);
              listRef.current!.scrollTop = 0;
            }}
            onKeyDown={handleKeyDown}
            placeholder={t('toolSearch.example')}
            isCode
            inputMode="search"
            enterKeyHint="go"
            enterKeyHint="go"
          />
          <IconButton icon={X} label={t('common.close')} onClick={onClose} />
        </div>

        <div
          ref={listRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          <div role="status">
            {options.length === 0 && (
              <EmptyState>
                {t('toolSearch.empty').replace('{query}', () => query.trim())}
              </EmptyState>
            )}
          </div>
          <div
            id={`${id}-list`}
            role="listbox"
            aria-label={t('toolSearch.label')}
            className="space-y-2 p-2 empty:hidden"
          >
            {groups.map((group, index) => (
              <div
                key={group.title}
                role="group"
                aria-labelledby={`${id}-group-${index}`}
              >
                <div
                  id={`${id}-group-${index}`}
                  className="px-3 py-1 text-xs font-semibold text-muted"
                >
                  {group.title}
                </div>
                {group.tools.map((tool) => (
                  <Link
                    key={tool.id}
                    id={optionId(tool.id)}
                    role="option"
                    aria-selected={tool === active}
                    tabIndex={-1}
                    to={buildLocalePath(locale, tool.path)}
                    {...preloadOnIntent(tool.id)}
                    onClick={onClose}
                    className={cn(
                      'flex min-h-11 items-center gap-3 rounded-md px-3 py-1 text-sm transition-colors duration-150',
                      tool === active
                        ? 'bg-surface-selected shadow-[inset_3px_0_0_var(--color-accent)]'
                        : 'hover:bg-surface-hover'
                    )}
                  >
                    {tool.icon && (
                      <tool.icon
                        aria-hidden
                        className="size-4 shrink-0 text-muted"
                      />
                    )}
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
                      <span className="font-medium">{tool.title}</span>
                      {tool.beta && <BetaBadge />}
                      <span className="text-muted">
                        {t(`toolSummary.${getToolI18nKey(tool)}`)}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>

        {active && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line bg-surface-muted px-3 py-2 text-xs text-muted">
            <span className="pointer-coarse:hidden">
              {(
                [
                  ['↑↓', 'commandPalette.navigate'],
                  ['Enter', 'commandPalette.select'],
                  ['Esc', 'commandPalette.close'],
                ] as const
              ).map(([key, label]) => (
                <Fragment key={key}>
                  <kbd className={KEY}>{key}</kbd> {t(label)}{' '}
                </Fragment>
              ))}
            </span>
            {/* An option of a listbox cannot contain another button */}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                // It moves to another group, but stays the active one
                setChosenId(active.id);
                toggleFavorite(active.id);
              }}
            >
              <Star
                aria-hidden
                className={cn(
                  'size-4 shrink-0',
                  isFavorite(active.id) && 'fill-current text-link'
                )}
              />
              {t(
                isFavorite(active.id)
                  ? 'sidebar.removeToolFromFavorites'
                  : 'sidebar.addToolToFavorites'
              ).replace('{tool}', active.title)}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
