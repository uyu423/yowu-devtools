import { useEffect, useRef } from 'react';
import { useI18n } from '@/hooks/useI18nHooks';
import { hasRealAds, requestAd } from '@/lib/ads';
import { cn } from '@/lib/utils';

/**
 * Height of a "fluid" unit before it loads, by the width of the block: Google
 * sets the real one. Assumes the picture above the text below 32rem, next to it
 * from there on. If real ads are higher, content below them moves: change it here.
 */
const RESERVED_HEIGHT = 'min-h-80 @lg:min-h-50';

/**
 * The one ad of a tool page. "Ads" in docs/design/DESIGN_SYSTEM.md says where it
 * stands. Its padding keeps 48px to controls above, below and, from `lg` on,
 * beside it, so it needs no margin and no wrapper.
 *
 * Label and frame appear only when Google shows something (`ad-shown` in
 * index.css). The space stays in any case, so that nothing moves when no ad
 * comes or when the ad script is blocked.
 */
export function GoogleAdsenseBlock() {
  const { t } = useI18n();
  const isReal = hasRealAds();
  const hasRequested = useRef(false);

  useEffect(() => {
    // StrictMode runs effects twice
    if (!isReal || hasRequested.current) return;
    hasRequested.current = true;
    requestAd();
  }, [isReal]);

  return (
    <div className="shrink-0 pt-8 pb-12 lg:px-6">
      <div className="group/ad @container mx-auto max-w-4xl">
        <p
          className={cn(
            'mb-1 text-center text-xs text-muted',
            isReal && 'invisible group-ad-shown/ad:visible'
          )}
        >
          {t('ads.label')}
        </p>
        <div
          className={cn(
            'rounded-lg border p-2',
            isReal
              ? 'border-transparent group-ad-shown/ad:border-line group-ad-shown/ad:bg-surface'
              : 'border-dashed border-line bg-surface-muted'
          )}
        >
          {/* Google does not resize what it has put here when the window gets
              narrower: scroll it here, so that the page does not */}
          <div className={cn(RESERVED_HEIGHT, 'overflow-x-auto')}>
            {isReal && (
              <ins
                className="adsbygoogle block"
                data-ad-client="ca-pub-2516647367332809"
                data-ad-slot="1679105600"
                data-ad-format="fluid"
                data-ad-layout-key="-gp-e+1c-4d+81"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
