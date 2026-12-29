import React from 'react';
import { Sidebar } from './Sidebar';
import { Menu, Search } from 'lucide-react';
import { useDialog } from '@/components/ui/useDialog';
import { buttonClasses, FOCUS_RING } from '@/components/ui/controlStyles';
import { IconButton } from '@/components/ui/IconButton';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useSidebarCollapse } from '@/hooks/useSidebarCollapse';
import { Link, useLocation } from 'react-router-dom';
import { buildLocalePath, getToolPathFromUrl } from '@/lib/i18nUtils';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/useI18nHooks';

const MAIN_ID = 'main-content';

interface AppLayoutProps {
  children: React.ReactNode;
  /** Opens the command palette */
  onOpenSearch: () => void;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  onOpenSearch,
}) => {
  const { locale, t } = useI18n();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const { isCollapsed, toggleCollapse } = useSidebarCollapse();
  const isDesktop = useIsDesktop();
  // On small screens the sidebar is a modal menu, on large ones part of the page
  const isMenuOpen = isSidebarOpen && !isDesktop;
  const closeMenu = () => setIsSidebarOpen(false);
  const menuRef = useDialog(isMenuOpen, closeMenu);

  // Another tool starts at its top; a language change keeps the position
  const mainRef = React.useRef<HTMLElement>(null);
  const toolPath = getToolPathFromUrl(useLocation().pathname);
  const shownPathRef = React.useRef(toolPath);
  React.useLayoutEffect(() => {
    if (shownPathRef.current !== toolPath) mainRef.current!.scrollTop = 0;
  }, [toolPath]);
  // The new page also gets the focus: the next Tab goes into the tool, not to
  // the next link of the sidebar. Not in a layout effect, because the menu or
  // the command palette first returns the focus to its button.
  React.useEffect(() => {
    if (shownPathRef.current === toolPath) return;
    shownPathRef.current = toolPath;
    const main = mainRef.current!;
    if (!main.contains(document.activeElement)) {
      main.focus({ preventScroll: true });
    }
  }, [toolPath]);

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-foreground">
      {/* Not followed as a link: a hash in the address may be shared input */}
      <a
        href={`#${MAIN_ID}`}
        onClick={(event) => {
          event.preventDefault();
          mainRef.current!.focus();
        }}
        className={buttonClasses(
          {},
          'fixed top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] z-70 not-focus:sr-only'
        )}
      >
        {t('sidebar.skipToContent')}
      </a>

      {/* Backdrop of the menu */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={closeMenu}
        />
      )}

      <div
        ref={menuRef}
        inert={!isDesktop && !isSidebarOpen}
        role={isMenuOpen ? 'dialog' : 'complementary'}
        aria-modal={isMenuOpen || undefined}
        aria-label={t('sidebar.appName')}
        tabIndex={isMenuOpen ? -1 : undefined}
        className={cn(
          'fixed inset-y-0 left-0 z-30 w-72 border-r border-line bg-surface pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] outline-hidden transition-transform duration-200 lg:static lg:shrink-0 lg:translate-x-0 lg:p-0 lg:transition-none',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
          isCollapsed && 'lg:w-16'
        )}
      >
        <Sidebar
          onCloseMobile={closeMenu}
          onOpenSearch={() => {
            closeMenu();
            onOpenSearch();
          }}
          // The menu always has room for the names
          isCollapsed={isCollapsed && isDesktop}
          onToggleCollapse={toggleCollapse}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-surface px-2 lg:hidden">
          <IconButton
            icon={Menu}
            label={t('sidebar.openMenu')}
            aria-expanded={isSidebarOpen}
            onClick={(event) => {
              // Safari does not focus a clicked button, but closing returns here
              event.currentTarget.focus();
              setIsSidebarOpen(true);
            }}
          />
          <Link
            to={buildLocalePath(locale, '/')}
            translate="no"
            className={cn('rounded-sm px-1 font-semibold', FOCUS_RING)}
          >
            {t('sidebar.appName')}
          </Link>
          <IconButton
            icon={Search}
            label={t('toolSearch.label')}
            className="ml-auto"
            onClick={(event) => {
              event.currentTarget.focus();
              onOpenSearch();
            }}
          />
        </header>

        <main
          id={MAIN_ID}
          ref={mainRef}
          tabIndex={-1}
          className="flex-1 overflow-auto outline-hidden"
        >
          {children}
        </main>
      </div>
    </div>
  );
};
