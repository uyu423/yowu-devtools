import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { FOCUS_RING } from '@/components/ui/controlStyles';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';

interface StudioLayoutProps {
  /** `ToolHeader` */
  header: ReactNode;
  /** `MediaPanel` and what belongs to it */
  children: ReactNode;
  /** `StudioPanel` */
  panel: ReactNode;
}

/**
 * Page of a studio: preview on the left, steps on the right. From `xl` on both columns
 * scroll by themselves, so that the preview stays next to the settings.
 */
export function StudioLayout({ header, children, panel }: StudioLayoutProps) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-full flex-col p-4 md:p-6 xl:h-full xl:min-h-160">
      {header}
      <div className="flex flex-col xl:min-h-0 xl:flex-1 xl:flex-row xl:gap-6">
        <div className="min-w-0 xl:flex-1 xl:overflow-y-auto">
          <div className="space-y-4">{children}</div>
          <p className="mt-4 text-center text-xs">
            <a
              href="https://github.com/uyu423/yowu-devtools/issues"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'inline-flex min-h-6 items-center gap-1 rounded-sm text-muted hover:underline pointer-coarse:min-h-8',
                FOCUS_RING
              )}
            >
              {t('sidebar.reportBug')}
              <ExternalLink aria-hidden className="size-4" />
            </a>
          </p>
          <GoogleAdsenseBlock />
        </div>
        <div className="min-w-0 xl:w-96 xl:shrink-0">{panel}</div>
      </div>
    </div>
  );
}
