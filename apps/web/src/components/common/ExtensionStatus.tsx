/** State of the Chrome extension, for all tools that send requests with it */

import {
  Download,
  Loader2,
  Plug,
  PlugZap,
  RefreshCw,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';
import { Badge, type Tone } from '@/components/ui/Badge';
import { buttonClasses, iconButtonClasses } from '@/components/ui/controlStyles';
import { Tooltip } from '@/components/ui/Tooltip';
import { useI18n } from '@/hooks/useI18nHooks';
import { EXTENSION_STORE_URL } from '@/lib/extension';
import type { ExtensionStatus as ExtensionStatusType } from '@/lib/extension';
import { cn } from '@/lib/utils';

interface ExtensionStatusProps {
  status: ExtensionStatusType;
  onRetry?: () => void;
  className?: string;
}

const STATES: Record<
  Exclude<ExtensionStatusType, 'not-installed'>,
  { icon: LucideIcon; key: string; tone: Tone }
> = {
  checking: { icon: Loader2, key: 'Checking', tone: 'neutral' },
  'permission-required': {
    icon: ShieldAlert,
    key: 'PermissionRequired',
    tone: 'warning',
  },
  connected: { icon: PlugZap, key: 'Connected', tone: 'info' },
};

export function ExtensionStatus({
  status,
  onRetry,
  className,
}: ExtensionStatusProps) {
  const { t } = useI18n();

  if (status !== 'not-installed') {
    const { icon: Icon, key, tone } = STATES[status];
    return (
      <div className={cn('flex items-center', className)}>
        <Tooltip
          content={t(`tool.apiTester.extensionTooltip${key}`)}
          position="bottom"
          align="left"
          nowrap={false}
          isFocusable
        >
          <Badge tone={tone} className="min-h-6">
            <Icon
              aria-hidden
              className={cn('size-4', status === 'checking' && 'animate-spin')}
            />
            {t(`tool.apiTester.extension${key}`)}
          </Badge>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <Tooltip
        content={t('tool.apiTester.extensionTooltipNotConnected')}
        position="bottom"
        align="left"
        nowrap={false}
      >
        <button
          type="button"
          onClick={onRetry}
          className={buttonClasses({ size: 'sm' })}
        >
          <Plug aria-hidden className="size-4 shrink-0 text-danger-text" />
          {t('tool.apiTester.extensionNotConnected')}
          <RefreshCw aria-hidden className="size-4 shrink-0 text-muted" />
        </button>
      </Tooltip>
      <Tooltip
        content={t('tool.apiTester.installExtensionTooltip')}
        position="bottom"
        nowrap={false}
      >
        <a
          href={EXTENSION_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={iconButtonClasses('sm')}
          aria-label={t('tool.apiTester.installExtension')}
        >
          <Download aria-hidden className="size-4" />
        </a>
      </Tooltip>
    </div>
  );
}
