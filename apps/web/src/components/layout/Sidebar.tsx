import {
  ChevronLeft,
  ChevronRight,
  Home,
  Laptop,
  Moon,
  Search,
  Settings,
  Star,
  Sun,
  X,
} from 'lucide-react';
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import logoImg from '@/assets/yowu-logo.jpeg';
import { InstallPrompt } from '@/components/common/InstallPrompt';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { StorageManagerModal } from '@/components/common/StorageManagerModal';
import { BetaBadge } from '@/components/ui/BetaBadge';
import { Button } from '@/components/ui/Button';
import {
  FOCUS_RING,
  FOCUS_RING_INSET,
  iconButtonClasses,
} from '@/components/ui/controlStyles';
import { IconButton } from '@/components/ui/IconButton';
import { Tooltip } from '@/components/ui/Tooltip';
import { useFavorites } from '@/hooks/useFavorites';
import { useI18n } from '@/hooks/useI18nHooks';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { usePersonalTools } from '@/hooks/usePersonalTools';
import { useTheme } from '@/hooks/useThemeHooks';
import { sortTools, useToolOrder } from '@/hooks/useToolOrder';
import { APP_VERSION } from '@/lib/constants';
import { REPOSITORY_URL } from '@/lib/homeContent';
import { buildLocalePath, getToolPathFromUrl } from '@/lib/i18nUtils';
import { isMac } from '@/lib/platform';
import { preloadOnIntent } from '@/lib/toolLoader';
import { flushToolStates } from '@/lib/toolStateStore';
import { cn } from '@/lib/utils';
import { getToolByPath, tools } from '@/tools';
import { groupTools } from '@/tools/categories';
import type { ToolDefinition } from '@/tools/types';
import { SettingsDialog } from './SettingsDialog';

const THEMES = [
  { value: 'light', labelKey: 'sidebar.lightMode', icon: Sun },
  { value: 'system', labelKey: 'sidebar.systemMode', icon: Laptop },
  { value: 'dark', labelKey: 'sidebar.darkMode', icon: Moon },
] as const;

/** Color of a link to a page. The open one also has a bar, not only a color. */
const pageLinkColors = (isActive: boolean) =>
  isActive
    ? 'bg-surface-selected text-link shadow-[inset_3px_0_0_var(--color-accent)]'
    : 'text-foreground hover:bg-surface-hover';

interface SidebarProps {
  onCloseMobile: () => void;
  /** Opens the command palette */
  onOpenSearch: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

interface ToolLinkProps {
  tool: ToolDefinition;
  onClick: () => void;
}

function CollapsedToolLink({ tool, onClick }: ToolLinkProps) {
  const { locale } = useI18n();
  return (
    <Tooltip content={tool.title} position="right" nowrap>
      <NavLink
        to={buildLocalePath(locale, tool.path)}
        onClick={onClick}
        {...preloadOnIntent(tool.id)}
        aria-label={tool.title}
        className={({ isActive }) =>
          cn(
            'flex size-10 items-center justify-center rounded-md transition-colors duration-150',
            FOCUS_RING_INSET,
            pageLinkColors(isActive)
          )
        }
      >
        {tool.icon && <tool.icon aria-hidden className="size-5" />}
      </NavLink>
    </Tooltip>
  );
}

/** A link and, next to it, the button for favorites */
function ToolRow({ tool, onClick }: ToolLinkProps) {
  const { locale, t } = useI18n();
  const { isFavorite, toggleFavorite } = useFavorites();
  const isStarred = isFavorite(tool.id);
  return (
    <li className="flex items-center gap-1">
      <NavLink
        to={buildLocalePath(locale, tool.path)}
        onClick={onClick}
        {...preloadOnIntent(tool.id)}
        className={({ isActive }) =>
          cn(
            'flex min-h-9 min-w-0 flex-1 items-center gap-3 rounded-md px-3 py-1 text-sm transition-colors duration-150 pointer-coarse:min-h-11',
            FOCUS_RING_INSET,
            pageLinkColors(isActive),
            isActive && 'font-medium'
          )
        }
      >
        {tool.icon && <tool.icon aria-hidden className="size-4 shrink-0" />}
        <span className="min-w-0 flex-1">{tool.title}</span>
        {tool.beta && <BetaBadge />}
      </NavLink>
      <IconButton
        size="sm"
        icon={Star}
        isFilled={isStarred}
        label={t(
          isStarred
            ? 'sidebar.removeToolFromFavorites'
            : 'sidebar.addToolToFavorites'
        ).replace('{tool}', tool.title)}
        onClick={() => toggleFavorite(tool.id)}
        className={cn('pointer-coarse:size-11', isStarred && 'text-link')}
      />
    </li>
  );
}

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-block rounded-sm py-1 underline-offset-2 hover:underline',
        FOCUS_RING
      )}
    >
      {children}
    </a>
  );
}

/**
 * Scrolls the list to the open tool if none of its links is visible. Not with
 * scrollIntoView(), which would also move the closed menu into the page.
 */
function useVisibleCurrentPage(openToolId: string | undefined) {
  const listRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = listRef.current!;
    const links = [...list.querySelectorAll('[aria-current="page"]')];
    const { top, bottom } = list.getBoundingClientRect();
    const boxes = links.map((link) => link.getBoundingClientRect());
    const isVisible = boxes.some((box) => box.top >= top && box.bottom <= bottom);
    if (boxes.length === 0 || isVisible) return;
    // The last one is in its group, where the related tools are
    list.scrollTop += boxes.at(-1)!.top - (top + bottom) / 2;
  }, [openToolId]);
  return listRef;
}

export function Sidebar({
  onCloseMobile,
  onOpenSearch,
  isCollapsed,
  onToggleCollapse,
}: SidebarProps) {
  const { t, locale } = useI18n();
  const { theme, setTheme } = useTheme();
  const isDesktop = useIsDesktop();
  const [toolOrder, setToolOrder] = useToolOrder();
  const [openDialog, setOpenDialog] = useState<'settings' | 'storage'>();
  const id = useId();

  const openTool = getToolByPath(getToolPathFromUrl(useLocation().pathname));
  const listRef = useVisibleCurrentPage(openTool?.id);
  const sections = [
    ...usePersonalTools(openTool?.id).map((list) => ({
      title: t(list.labelKey),
      tools: list.tools as readonly ToolDefinition[],
    })),
    ...groupTools(tools).map((group) => ({
      title: t(`toolCategory.${group.category}`),
      tools: sortTools(group.tools, toolOrder),
    })),
  ];

  // The two states have different buttons, so the focus goes to the other one
  const toggleRef = useRef<HTMLButtonElement>(null);
  const shownCollapsedRef = useRef(isCollapsed);
  useLayoutEffect(() => {
    if (shownCollapsedRef.current === isCollapsed) return;
    shownCollapsedRef.current = isCollapsed;
    if (document.activeElement === document.body) toggleRef.current?.focus();
  }, [isCollapsed]);

  // Safari does not focus a clicked button, but closing returns the focus to it
  const openSearch = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.focus();
    onOpenSearch();
  };
  const openSettings = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.focus();
    setOpenDialog('settings');
  };
  const dialogs = (
    <>
      <SettingsDialog
        isOpen={openDialog === 'settings'}
        onClose={() => setOpenDialog(undefined)}
        toolOrder={toolOrder}
        onToolOrderChange={setToolOrder}
        onOpenStorage={() => {
          // The dialog shows what is stored, and what it deletes must not come back
          flushToolStates();
          setOpenDialog('storage');
        }}
      />
      <StorageManagerModal
        isOpen={openDialog === 'storage'}
        onClose={() => setOpenDialog(undefined)}
      />
    </>
  );

  if (isCollapsed) {
    return (
      <div key="collapsed" className="flex h-full w-16 flex-col items-center">
        <div className="flex shrink-0 flex-col items-center gap-1 border-b border-line p-2">
          <IconButton
            ref={toggleRef}
            icon={ChevronRight}
            label={t('sidebar.expandSidebar')}
            onClick={onToggleCollapse}
          />
          <Tooltip content={t('sidebar.home')} position="right" nowrap>
            <NavLink
              to={buildLocalePath(locale, '/')}
              end
              aria-label={t('sidebar.home')}
              className={iconButtonClasses()}
            >
              <Home aria-hidden className="size-4" />
            </NavLink>
          </Tooltip>
          <IconButton
            icon={Search}
            label={t('toolSearch.label')}
            onClick={openSearch}
          />
        </div>
        {/* 63px without the border. A scrollbar that takes space has up to 17px,
            so the links of 40px fit beside it only without padding. */}
        <div
          ref={listRef}
          className="min-h-0 w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:thin]"
        >
          <nav
            aria-label={t('sidebar.allTools')}
            className="divide-y divide-line"
          >
            {sections.map((section) => (
              <ul
                key={section.title}
                aria-label={section.title}
                className="flex flex-col items-center py-2"
              >
                {section.tools.map((tool) => (
                  <li key={tool.id}>
                    <CollapsedToolLink tool={tool} onClick={onCloseMobile} />
                  </li>
                ))}
              </ul>
            ))}
          </nav>
        </div>
        <div className="shrink-0 border-t border-line p-2">
          <IconButton
            icon={Settings}
            label={t('sidebar.settings')}
            onClick={openSettings}
          />
        </div>
        {dialogs}
      </div>
    );
  }

  return (
    <div key="open" className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3">
        <a
          href="https://yowu.dev/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('sidebar.goToYowuDev')}
          title={t('sidebar.goToYowuDev')}
          className={cn(
            'block size-8 shrink-0 overflow-hidden rounded-full border border-line',
            FOCUS_RING
          )}
        >
          <img src={logoImg} alt="" className="size-full object-cover" />
        </a>
        <NavLink
          to={buildLocalePath(locale, '/')}
          end
          onClick={onCloseMobile}
          translate="no"
          className={cn(
            'min-w-0 flex-1 rounded-sm text-base font-semibold whitespace-nowrap hover:text-link',
            FOCUS_RING
          )}
        >
          {t('sidebar.appName')}
        </NavLink>
        {isDesktop ? (
          <IconButton
            ref={toggleRef}
            icon={ChevronLeft}
            label={t('sidebar.collapseSidebar')}
            onClick={onToggleCollapse}
          />
        ) : (
          <IconButton
            icon={X}
            label={t('sidebar.closeMenu')}
            onClick={onCloseMobile}
          />
        )}
      </div>

      <div className="shrink-0 px-3 pt-3">
        <Button
          icon={Search}
          aria-keyshortcuts="Control+K Meta+K"
          onClick={openSearch}
          className="w-full justify-start px-3 text-muted"
        >
          <span className="flex-1 text-left">{t('toolSearch.label')}</span>
          <kbd aria-hidden className="font-sans text-xs pointer-coarse:hidden">
            {isMac() ? '⌘K' : 'Ctrl+K'}
          </kbd>
        </Button>
      </div>

      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3"
      >
        <nav aria-label={t('sidebar.allTools')} className="space-y-4">
          {sections.map((section, index) => (
            <div key={section.title}>
              <p
                id={`${id}-${index}`}
                className="px-3 py-1 text-xs font-semibold text-muted"
              >
                {section.title}
              </p>
              <ul aria-labelledby={`${id}-${index}`}>
                {section.tools.map((tool) => (
                  <ToolRow key={tool.id} tool={tool} onClick={onCloseMobile} />
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-4 flex flex-wrap gap-x-3 border-t border-line px-3 pt-3 text-xs text-muted">
          <FooterLink href={`${REPOSITORY_URL}/issues`}>
            {t('sidebar.suggestFeature')}
          </FooterLink>
          <FooterLink href={REPOSITORY_URL}>{t('sidebar.sourceCode')}</FooterLink>
          <FooterLink href={`${REPOSITORY_URL}/blob/main/LICENSE`}>
            {t('sidebar.license')}
          </FooterLink>
          <FooterLink href="https://www.gnu.org/licenses/gpl-3.0.html#section15">
            {t('sidebar.noWarranty')}
          </FooterLink>
          <span className="py-1">v{APP_VERSION}</span>
        </div>
      </div>

      {/* Takes its space from the list above, so nothing visible moves. Small
          screens have it on the home page. */}
      {isDesktop && (
        <InstallPrompt className="shrink-0 border-t border-line p-3" />
      )}

      <div className="shrink-0 space-y-2 border-t border-line p-3">
        <LanguageSelector />
        <div className="flex flex-wrap items-center justify-between gap-1">
          <Button
            variant="ghost"
            icon={Settings}
            onClick={openSettings}
            className="px-2"
          >
            {t('sidebar.settings')}
          </Button>
          <div role="group" aria-label={t('sidebar.theme')} className="flex gap-1">
            {THEMES.map(({ value, labelKey, icon }) => (
              <IconButton
                key={value}
                icon={icon}
                label={t(labelKey)}
                aria-pressed={theme === value}
                onClick={() => setTheme(value)}
                className={cn(
                  theme === value &&
                    'border-accent bg-surface-selected text-link'
                )}
              />
            ))}
          </div>
        </div>
      </div>
      {dialogs}
    </div>
  );
}
