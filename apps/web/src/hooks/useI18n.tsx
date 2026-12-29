import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { I18nContext, type I18nContextValue } from './i18nContext';
import type { LocaleCode } from '@/lib/constants';
import { DEFAULT_LOCALE } from '@/lib/constants';
import { textLoader } from '@/lib/textLoader';
import { detectLocale, saveLocale, saveOpenedLocale, getToolPathFromUrl, buildLocalePath, getLocaleFromUrl, getStoredLocale } from '@/lib/i18nUtils';

/**
 * Get nested value from object using dot notation
 * Example: getNestedValue(obj, 'common.copy') -> obj.common.copy
 */
function getNestedValue(obj: Record<string, unknown>, path: string): string {
  const keys = path.split('.');
  let value: unknown = obj;
  for (const key of keys) {
    if (value === undefined || value === null || typeof value !== 'object') {
      return path; // Fallback to key if not found
    }
    value = (value as Record<string, unknown>)[key];
  }
  return typeof value === 'string' ? value : path;
}

function useProvideI18n(): I18nContextValue {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Detect locale from URL or localStorage or browser. Again after every
  // navigation: English on `/json/` in a Korean browser has the same address.
  const wanted = useMemo<LocaleCode>(() =>
    detectLocale(location.pathname),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location.pathname, location.key]
  );

  // Another address can need a language that is not loaded yet, for example
  // after it was changed in another tab. The page stays as it is until then.
  const wantedTexts = useSyncExternalStore(textLoader.subscribe, () =>
    textLoader.get(wanted)
  );
  const [shown, setShown] = useState(wantedTexts ? wanted : DEFAULT_LOCALE);
  const locale = wantedTexts ? wanted : shown;
  if (locale !== shown) setShown(locale);
  // main.tsx renders the app only after the first texts were loaded
  const resources = wantedTexts ?? textLoader.get(shown)!;

  // Redirect to locale-prefixed URL if needed (but skip for search engine bots)
  // This ensures URL matches the stored locale preference while avoiding SEO issues
  useEffect(() => {
    // Skip redirect for search engine bots to prevent Google Search Console errors
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
    const isSearchEngineBot = /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|sogou|exabot|facebot|ia_archiver/i.test(userAgent);
    
    if (isSearchEngineBot) {
      return; // Don't redirect for bots
    }

    const urlLocale = getLocaleFromUrl(location.pathname);
    const storedLocale = getStoredLocale();

    // Redirect conditions:
    // 1. URL has no locale prefix (urlLocale is null)
    // 2. localStorage has a stored locale
    // 3. Stored locale is NOT the default locale (en-US)
    // In this case, redirect to the stored locale URL
    // Note: No infinite loop because after redirect, urlLocale will not be null
    if (urlLocale === null && storedLocale && storedLocale !== DEFAULT_LOCALE) {
      const toolPath = getToolPathFromUrl(location.pathname);
      const newPath = buildLocalePath(storedLocale, toolPath);
      // Keep a shared link's content across the redirect
      navigate(`${newPath}${location.hash}`, {
        replace: true,
        state: location.state,
      });
    }
  }, [location.pathname, location.hash, location.state, navigate]);

  // Remember a language that the address names, even if it cannot be shown now.
  // One that was only detected from the browser is not a choice of the user.
  const namedLocale = getLocaleFromUrl(location.pathname);
  useEffect(() => {
    if (namedLocale) saveOpenedLocale(namedLocale);
  }, [namedLocale]);

  // Update document lang attribute when locale changes (for accessibility and SEO)
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Translation function
  const t = useCallback((key: string): string => {
    const value = getNestedValue(resources, key);
    if (value === key) {
      // Key not found, try fallback to en-US if it was loaded.
      // locales.test.ts makes sure that no language lacks a text
      const english = textLoader.get(DEFAULT_LOCALE);
      const fallbackValue = english ? getNestedValue(english, key) : key;
      if (fallbackValue !== key) {
        console.warn(`[i18n] Key "${key}" not found in ${locale}, using en-US fallback`);
        return fallbackValue;
      }
      console.warn(`[i18n] Key "${key}" not found in any locale`);
    }
    return value;
  }, [locale, resources]);

  // For what continues after waiting for texts
  const latestRef = useRef({ location, navigate, t });
  useLayoutEffect(() => {
    latestRef.current = { location, navigate, t };
  });

  // Never reload the page here: the open tool may have unsaved content
  const reportMissingTexts = useCallback(() => {
    toast.error(latestRef.current.t('common.languageLoadFailed'), {
      id: 'language-load-failed',
    });
  }, []);

  useEffect(() => {
    if (wantedTexts) return;
    let isCurrent = true;
    textLoader.load(wanted).catch(() => {
      if (isCurrent) reportMissingTexts();
    });
    return () => {
      isCurrent = false;
    };
  }, [wanted, wantedTexts, reportMissingTexts]);

  // Set locale and update URL, once the texts are there
  const chosenRef = useRef<LocaleCode>(null);
  const setLocale = useCallback((newLocale: LocaleCode) => {
    chosenRef.current = newLocale;
    if (newLocale === locale && newLocale === wanted) {
      return; // No change needed
    }

    const show = () => {
      // Another language was chosen while this one was loading
      if (chosenRef.current !== newLocale) return;
      const { location, navigate } = latestRef.current;

      // Get current tool path (without locale prefix)
      const toolPath = getToolPathFromUrl(location.pathname);

      // Build new path with locale prefix
      const newPath = buildLocalePath(newLocale, toolPath);

      // Preserve shared content, which is in the hash or in router state
      const { hash, state } = location;

      // Saved first: an address without a language reads it
      saveLocale(newLocale);

      // Navigate to new locale URL
      navigate(`${newPath}${hash}`, { replace: true, state });
    };

    if (textLoader.get(newLocale)) {
      show();
    } else {
      textLoader.load(newLocale).then(show, () => {
        if (chosenRef.current === newLocale) reportMissingTexts();
      });
    }
  }, [locale, wanted, reportMissingTexts]);

  return useMemo(
    () => ({
      locale,
      t,
      setLocale,
      resources,
    }),
    [locale, t, setLocale, resources]
  );
}

// Internal I18nProvider - exported for use in I18nProvider component file
export function I18nProviderInternal({ children }: { children: React.ReactNode }) {
  const value = useProvideI18n();
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

