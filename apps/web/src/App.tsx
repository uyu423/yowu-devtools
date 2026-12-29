import '@/lib/popStateGuard';
import { SUPPORTED_LOCALES } from '@/lib/constants';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { getToolPathFromUrl } from '@/lib/i18nUtils';
import { getToolByPath, getToolI18nKey, tools } from '@/tools';
import { Suspense, lazy, useEffect, useState } from 'react';

import { AppLayout } from '@/components/layout/AppLayout';
import { CommandPalette } from '@/components/common/CommandPalette';
import { HomePage } from '@/components/home/HomePage';
import { PWAPrompt } from '@/components/common/PWAPrompt';
import { Toaster } from 'sonner';
import { ToolInfoSection } from '@/components/common/ToolInfoSection';
import { ToolPage } from '@/components/common/ToolPage';
import { trackPageView } from '@/lib/analytics';
import { useI18n } from '@/hooks/useI18nHooks';
import { usePageSeo } from '@/hooks/usePageSeo';
import { useRecentTools } from '@/hooks/useRecentTools';
import { useResolvedTheme } from '@/hooks/useThemeHooks';
import { useStorageNotice } from '@/hooks/useStorageNotice';

// Review page of the shared components. The build leaves out the import.
const ComponentsPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/components/dev/ComponentsPage').then((module) => ({
        default: module.ComponentsPage,
      }))
    )
  : null;

function AppContent() {
  const location = useLocation();
  const { addRecentTool } = useRecentTools();
  const { locale } = useI18n();

  // Extract tool path (without locale prefix)
  const toolPath = getToolPathFromUrl(location.pathname);

  const currentTool = getToolByPath(toolPath);

  usePageSeo(currentTool && getToolI18nKey(currentTool));

  // 도구 페이지 진입 시 최근 사용한 도구에 추가
  useEffect(() => {
    if (currentTool) {
      addRecentTool(currentTool.id);
    }
  }, [currentTool, addRecentTool]);

  useEffect(() => {
    trackPageView(currentTool?.id ?? 'home', locale);
  }, [currentTool, locale]);

  return (
    <>
      <Routes>
        {/* Home page routes */}
        <Route path="/" element={<HomePage />} />

        {/* Locale-prefixed home page routes */}
        {SUPPORTED_LOCALES.map((locale) => (
          <Route
            key={locale.code}
            path={`/${locale.code}`}
            element={<HomePage />}
          />
        ))}

        {/* Tool routes (without locale prefix - en-US, backward compatibility) */}
        {tools.map((tool) => (
          <Route
            key={tool.id}
            path={tool.path}
            element={<ToolPage tool={tool} />}
          />
        ))}

        {/* Locale-prefixed tool routes */}
        {SUPPORTED_LOCALES.flatMap((locale) =>
          tools.map((tool) => (
            <Route
              key={`${locale.code}-${tool.id}`}
              path={`/${locale.code}${tool.path}`}
              element={<ToolPage tool={tool} />}
            />
          ))
        )}

        {ComponentsPage && (
          <Route
            path="/:locale?/dev/components"
            element={
              <Suspense>
                <ComponentsPage />
              </Suspense>
            }
          />
        )}

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* After the tool, not inside it: tool layouts stay as they are */}
      {currentTool && <ToolInfoSection toolId={currentTool.id} />}
    </>
  );
}

function App() {
  const resolvedTheme = useResolvedTheme();
  useStorageNotice();
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // Command Palette keyboard shortcut (⌘K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for ⌘K (Mac) or Ctrl+K (Windows/Linux)
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <AppLayout onOpenSearch={() => setIsCommandPaletteOpen(true)}>
        <AppContent />
      </AppLayout>
      <Toaster
        position="bottom-center"
        // Above the home indicator
        offset={{ bottom: 'max(24px, env(safe-area-inset-bottom))' }}
        mobileOffset={{ bottom: 'max(16px, env(safe-area-inset-bottom))' }}
        theme={resolvedTheme}
        toastOptions={{
          classNames: { toast: 'bg-surface border border-line text-foreground' },
        }}
      />
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
      <PWAPrompt />
    </>
  );
}

export default App;
