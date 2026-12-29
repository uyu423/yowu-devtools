/**
 * Usage statistics (Google Analytics 4).
 *
 * Only the tool, the UI language and the fact that a tool was used are sent.
 * Tool input and shared links must never reach this module: page addresses are
 * rebuilt from the path alone, without query or fragment. The one exception is
 * the page load that gtag.js reports on its own; the inline script in index.html
 * has removed shared input from the address by then.
 */
import { PRODUCTION_HOST } from './constants';

const MEASUREMENT_ID = 'G-SFW7N50CKL';

/** Analytics cookies stay off here unless the consent banner allows them */
const CONSENT_REQUIRED_REGIONS = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU',
  'IE', 'IS', 'IT', 'LV', 'LI', 'LT', 'LU', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO',
  'SK', 'SI', 'ES', 'SE', 'GB', 'CH',
];

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
  interface Navigator {
    globalPrivacyControl?: boolean;
  }
}

let enabled = false;
let firstViewSent = false;
const usedTools = new Set<string>();

function gtag(...args: unknown[]) {
  void args;
  // gtag.js only understands the `arguments` object, not an array
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

function optedOut(): boolean {
  return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
}

function withoutPayload(url: string): string {
  try {
    const { origin, pathname } = new URL(url);
    return `${origin}${pathname}`;
  } catch {
    return '';
  }
}

export function startAnalytics(): void {
  if (enabled || window.location.hostname !== PRODUCTION_HOST || optedOut()) {
    return;
  }
  enabled = true;

  gtag('consent', 'default', {
    analytics_storage: 'denied',
    region: CONSENT_REQUIRED_REGIONS,
  });
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: withoutPayload(window.location.href),
    page_referrer: withoutPayload(document.referrer),
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.append(script);
}

export function trackPageView(toolId: string, locale: string): void {
  if (!enabled) return;
  const page = {
    page_location: withoutPayload(window.location.href),
    page_title: toolId,
    tool_id: toolId,
    ui_locale: locale,
  };
  // `set` also covers events that gtag.js sends on its own
  gtag('set', page);
  if (!firstViewSent) {
    // gtag.js reports the page load itself, whatever `send_page_view` says
    firstViewSent = true;
    return;
  }
  gtag('event', 'page_view', page);
}

/** Counts a tool once per page load, on the first change the user makes. */
export function trackToolUse(toolId: string): void {
  if (!enabled || usedTools.has(toolId)) return;
  usedTools.add(toolId);
  gtag('event', 'tool_use', { tool_id: toolId });
}
