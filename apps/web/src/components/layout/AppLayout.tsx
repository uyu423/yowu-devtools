import React from 'react';
import { Sidebar } from './Sidebar';
import { Menu } from 'lucide-react';
import { useDialog } from '@/components/ui/useDialog';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useSidebarCollapse } from '@/hooks/useSidebarCollapse';
import { useLocation } from 'react-router-dom';
import { getToolPathFromUrl } from '@/lib/i18nUtils';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/useI18nHooks';
import { NavigationProgress } from '@/components/ui/NavigationProgress';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useI18n();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const { isCollapsed, toggleCollapse } = useSidebarCollapse();
  const isDesktop = useIsDesktop();
  // On small screens the sidebar is a modal menu, on large ones part of the page
  const isMenuOpen = isSidebarOpen && !isDesktop;
  const menuRef = useDialog(isMenuOpen, () => setIsSidebarOpen(false));

  // Another tool starts at its top; a language change keeps the position
  const mainRef = React.useRef<HTMLElement>(null);
  const toolPath = getToolPathFromUrl(useLocation().pathname);
  const shownPathRef = React.useRef(toolPath);
  React.useLayoutEffect(() => {
    const main = mainRef.current;
    if (!main || shownPathRef.current === toolPath) return;
    shownPathRef.current = toolPath;
    main.scrollTop = 0;
    // The link that was used went away with the old page, and the next Tab
    // would continue from where it was
    if (document.activeElement === document.body) {
      main.focus({ preventScroll: true });
    }
  }, [toolPath]);

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white overflow-hidden">
      {/* Navigation Progress Bar */}
      <NavigationProgress />

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        ref={menuRef}
        inert={!isDesktop && !isSidebarOpen}
        {...(isMenuOpen && {
          role: 'dialog',
          'aria-modal': true,
          'aria-label': t('sidebar.appName'),
          tabIndex: -1,
        })}
        className={cn(
          'focus:outline-none fixed inset-y-0 left-0 z-30 bg-white dark:bg-gray-900 border-r dark:border-gray-800 transform transition-all duration-200 ease-in-out lg:translate-x-0 lg:static',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
          // Desktop: width based on collapse state
          isCollapsed ? 'lg:w-16' : 'lg:w-72',
          // Mobile: always full width when open
          'w-72'
        )}
      >
        <Sidebar 
          onCloseMobile={() => setIsSidebarOpen(false)} 
          isCollapsed={isCollapsed}
          onToggleCollapse={toggleCollapse}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-gray-50 dark:bg-gray-900">
        {/* Mobile Header */}
        <div className="h-14 border-b dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center px-4 lg:hidden shrink-0">
          <button 
            onClick={(event) => {
              // Safari does not focus a clicked button, but closing returns here
              event.currentTarget.focus();
              setIsSidebarOpen(true);
            }}
            aria-label={t('sidebar.openMenu')}
            aria-expanded={isSidebarOpen}
            className="p-2 -ml-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-900 dark:text-white"
          >
            <Menu className="w-6 h-6" />
          </button>
          <span className="ml-2 font-semibold text-gray-900 dark:text-white">Yowu's DevTools</span>
        </div>

        {/* Scrollable Area */}
        <main
          ref={mainRef}
          tabIndex={-1}
          className="flex-1 overflow-auto bg-gray-50 dark:bg-gray-900 focus:outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  );
};
