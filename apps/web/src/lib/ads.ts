import { PRODUCTION_HOST } from './constants';

declare global {
  interface Window {
    adsbygoogle?: object[];
  }
}

/**
 * Whether this page shows real ads. Google counts every ad request, so local and
 * test builds must not send any. The inline script in index.html makes the same
 * choice for the AdSense script (tested).
 */
export const hasRealAds = () => window.location.hostname === PRODUCTION_HOST;

/** Asks AdSense to fill the one ad on the page that is still empty. */
export function requestAd(): void {
  try {
    // The script may not have loaded yet: it works through this list later
    (window.adsbygoogle ??= []).push({});
  } catch (error) {
    console.error('AdSense error:', error);
  }
}
