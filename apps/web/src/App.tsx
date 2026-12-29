import { APP_VERSION, SUPPORTED_LOCALES } from '@/lib/constants';
import { Command, Keyboard } from 'lucide-react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { buildLocalePath, getToolPathFromUrl } from '@/lib/i18nUtils';
import { getToolByPath, getToolI18nKey, tools } from '@/tools';
import { Suspense, lazy, useEffect, useState } from 'react';

import { AppLayout } from '@/components/layout/AppLayout';
import { CommandPalette } from '@/components/common/CommandPalette';
import { GithubIcon } from '@/components/ui/GithubIcon';
import { PWAPrompt } from '@/components/common/PWAPrompt';
import { Toaster } from 'sonner';
import { ToolInfoSection } from '@/components/common/ToolInfoSection';
import { ToolPage } from '@/components/common/ToolPage';
import { preloadOnIntent } from '@/lib/toolLoader';
import { trackPageView } from '@/lib/analytics';
import { useI18n } from '@/hooks/useI18nHooks';
import { usePageSeo } from '@/hooks/usePageSeo';
import { useRecentTools } from '@/hooks/useRecentTools';
import { useResolvedTheme } from '@/hooks/useThemeHooks';

// Review page of the shared components. The build leaves out the import.
const ComponentsPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/components/dev/ComponentsPage').then((module) => ({
        default: module.ComponentsPage,
      }))
    )
  : null;

// Home page component (reusable for both / and /{locale}/)
function HomePage() {
  const { locale, t } = useI18n();
  const getLocalePath = (path: string) => buildLocalePath(locale, path);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Hero Section */}
      <div className="mb-12">
        <h1 className="flex flex-col md:flex-row md:items-baseline gap-2 md:gap-3 text-2xl sm:text-4xl font-bold mb-6 text-gray-900 dark:text-white">
          <span>{t('homepage.title')}</span>
          <span className="inline-flex items-center w-fit px-2 py-0.5 rounded-md text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50 leading-none">
            v{APP_VERSION}
          </span>
        </h1>
        <p className="text-lg text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
          {t('homepage.heroDescription')}
        </p>

        {/* Why it exists */}
        <div className="mt-8 space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {t('homepage.whyItExists')}
          </h2>
          <ul className="space-y-3 text-gray-700 dark:text-gray-300">
            <li className="flex items-start">
              <span className="text-blue-600 dark:text-blue-400 mr-2">•</span>
              <span>
                <strong>{t('homepage.privacyFirst')}</strong> –{' '}
                {t('homepage.privacyFirstDescription')}
              </span>
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 dark:text-blue-400 mr-2">•</span>
              <span>
                <strong>{t('homepage.fastEfficient')}</strong> –{' '}
                {t('homepage.fastEfficientDescription')}
              </span>
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 dark:text-blue-400 mr-2">•</span>
              <span>
                <strong>{t('homepage.installablePwa')}</strong> –{' '}
                {t('homepage.installablePwaDescription')}
              </span>
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 dark:text-blue-400 mr-2">•</span>
              <span>
                <strong>{t('homepage.openAuditable')}</strong> –{' '}
                {t('homepage.openAuditableDescription')}
              </span>
            </li>
          </ul>
          <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-gray-600 dark:text-gray-400">
              <p>{t('homepage.hostedOn')}</p>
              <div className="flex items-center gap-3">
                <a
                  href="https://github.com/uyu423/yowu-devtools"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                >
                  <GithubIcon className="w-4 h-4" />
                  <span>{t('homepage.viewOnGithub')}</span>
                </a>
                <a
                  href="https://github.com/uyu423/yowu-devtools/stargazers"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex"
                >
                  <img
                    src="https://img.shields.io/github/stars/uyu423/yowu-devtools?style=flat-square"
                    alt="GitHub stars"
                  />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Command Palette Feature */}
      <div className="mb-12 p-6 bg-linear-to-r/srgb from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <div className="flex items-start gap-4">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
            <Command className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {t('homepage.quickNavigation')}
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              {t('homepage.quickNavigationDescription').split('{cmdK}')[0]}
              <kbd className="px-2 py-1 text-xs font-semibold text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-sm shadow-xs">
                ⌘K
              </kbd>
              {t('homepage.quickNavigationDescription')
                .split('{cmdK}')[1]
                ?.split('{ctrlK}')[0] || ' / '}
              <kbd className="px-2 py-1 text-xs font-semibold text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-sm shadow-xs">
                Ctrl+K
              </kbd>
              {t('homepage.quickNavigationDescription').split('{ctrlK}')[1] ||
                ''}
            </p>
            <div className="flex flex-wrap gap-2 text-sm text-gray-600 dark:text-gray-400">
              <span className="flex items-center gap-1">
                <Keyboard className="w-4 h-4" />
                {t('homepage.searchByName')}
              </span>
              <span className="flex items-center gap-1">
                <Keyboard className="w-4 h-4" />
                {t('homepage.navigateWithArrows')}
              </span>
              <span className="flex items-center gap-1">
                <Keyboard className="w-4 h-4" />
                {t('homepage.accessFavorites')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tools Grid */}
      <div className="mt-12">
        <h2 className="text-2xl font-semibold mb-6 text-gray-900 dark:text-white">
          {t('homepage.availableTools')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...tools].reverse().map((tool) => (
            <Link
              key={tool.id}
              to={getLocalePath(tool.path)}
              {...preloadOnIntent(tool.id)}
              className="group block p-5 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all bg-white dark:bg-gray-800"
            >
              <div className="flex items-start mb-2">
                {tool.icon && (
                  <tool.icon className="w-5 h-5 mr-2 text-blue-600 dark:text-blue-400 opacity-70 group-hover:opacity-100 transition-opacity" />
                )}
                <div className="font-semibold text-lg text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {tool.title}
                </div>
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {t(`tool.${getToolI18nKey(tool)}.description`)}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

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
    <AppLayout>
      <Toaster
        position="bottom-center"
        theme={resolvedTheme}
        toastOptions={{
          classNames: {
            toast:
              'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100',
            success:
              'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700',
            error:
              'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700',
            info: 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700',
          },
        }}
      />
      <AppContent />
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
      <PWAPrompt />
    </AppLayout>
  );
}

export default App;
