// i18n utility functions
import type { LocaleCode } from './constants';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, LOCALE_STORAGE_KEY } from './constants';
import { safeLocalStorage, type WriteOptions } from './safeStorage';

/**
 * Extract locale from URL path
 * Examples:
 * - /ko-KR/json -> 'ko-KR'
 * - /json -> null
 * - / -> null
 */
export function getLocaleFromUrl(pathname: string): LocaleCode | null {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) {
    return null;
  }

  const firstSegment = segments[0];
  const locale = SUPPORTED_LOCALES.find((loc) => loc.code === firstSegment);
  return locale ? (locale.code as LocaleCode) : null;
}

const isLocaleCode = (text: string): text is LocaleCode =>
  SUPPORTED_LOCALES.some(({ code }) => code === text);

/**
 * Get locale from localStorage
 */
export function getStoredLocale(): LocaleCode | null {
  const stored = safeLocalStorage.read(LOCALE_STORAGE_KEY);
  return stored !== null && isLocaleCode(stored) ? stored : null;
}

/**
 * Find best matching locale from navigator.language
 * Examples:
 * - 'ko' -> 'ko-KR'
 * - 'ko-KR' -> 'ko-KR'
 * - 'ja' -> 'ja-JP'
 * - 'en' -> 'en-US'
 * - 'fr' -> null (not supported)
 */
export function getBestMatchLocale(browserLanguage: string): LocaleCode | null {
  // Exact match
  const exactMatch = SUPPORTED_LOCALES.find(
    (loc) => loc.code === browserLanguage
  );
  if (exactMatch) {
    return exactMatch.code;
  }

  // Language code match (e.g., 'ko' -> 'ko-KR')
  const languageCode = browserLanguage.split('-')[0];
  const languageMatch = SUPPORTED_LOCALES.find(
    (loc) => loc.code.split('-')[0] === languageCode
  );
  if (languageMatch) {
    return languageMatch.code;
  }

  return null;
}

/**
 * Detect locale with priority:
 * 1. URL locale prefix
 * 2. localStorage stored locale
 * 3. navigator.language best match
 * 4. Default locale (en-US)
 */
export function detectLocale(pathname: string): LocaleCode {
  // 1. URL locale prefix (highest priority)
  const urlLocale = getLocaleFromUrl(pathname);
  if (urlLocale) {
    return urlLocale;
  }

  // 2. localStorage stored locale
  const storedLocale = getStoredLocale();
  if (storedLocale) {
    return storedLocale;
  }

  // 3. navigator.language best match
  if (typeof navigator !== 'undefined' && navigator.language) {
    const browserMatch = getBestMatchLocale(navigator.language);
    if (browserMatch) {
      return browserMatch;
    }
  }

  // 4. Default locale (fallback)
  return DEFAULT_LOCALE;
}

/**
 * Save locale to localStorage
 */
export function saveLocale(locale: LocaleCode, options?: WriteOptions): void {
  safeLocalStorage.write(LOCALE_STORAGE_KEY, locale, options);
}

/**
 * Remember the language of an opened address. The user did not change a
 * setting, so an unknown language of a newer version stays stored.
 */
export function saveOpenedLocale(locale: LocaleCode): void {
  if (locale === getStoredLocale()) return;
  saveLocale(locale, { isSilent: true, canReplace: isLocaleCode });
}

/**
 * Extract tool path from URL (removes locale prefix if present)
 * Examples:
 * - /ko-KR/json -> /json
 * - /json/ -> /json
 * - /ko-KR/ -> /
 * - / -> /
 */
export function getToolPathFromUrl(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) {
    return '/';
  }

  const firstSegment = segments[0];
  const isLocale = SUPPORTED_LOCALES.some((loc) => loc.code === firstSegment);
  
  if (isLocale) {
    // Remove locale prefix
    const toolSegments = segments.slice(1);
    return toolSegments.length === 0 ? '/' : `/${toolSegments.join('/')}`;
  }

  // No locale prefix; drop any trailing slash so the result matches tool.path
  return `/${segments.join('/')}`;
}

/**
 * Build URL path with locale prefix.
 * Paths end with a slash because GitHub Pages serves `/json/index.html` at
 * `/json/` and answers `/json` with a 301.
 * Examples:
 * - buildLocalePath('en-US', '/json') -> '/json/' (en-US is default, no prefix)
 * - buildLocalePath('ko-KR', '/json') -> '/ko-KR/json/'
 * - buildLocalePath('ko-KR', '/') -> '/ko-KR/'
 */
export function buildLocalePath(locale: LocaleCode, toolPath: string): string {
  const segments = toolPath.split('/').filter(Boolean);
  if (locale !== DEFAULT_LOCALE) {
    // Default locale (en-US) has no prefix for backward compatibility
    segments.unshift(locale);
  }
  return segments.length === 0 ? '/' : `/${segments.join('/')}/`;
}
