/** The links of the sidebar: to a tool, open or collapsed, and to other sites */

import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Star } from 'lucide-react';
import { BetaBadge } from '@/components/ui/BetaBadge';
import { FOCUS_RING, FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import { IconButton } from '@/components/ui/IconButton';
import { Tooltip } from '@/components/ui/Tooltip';
import { useFavorites } from '@/hooks/useFavorites';
import { useI18n } from '@/hooks/useI18nHooks';
import { buildLocalePath } from '@/lib/i18nUtils';
import { preloadOnIntent } from '@/lib/toolLoader';
import { cn } from '@/lib/utils';
import type { ToolDefinition } from '@/tools/types';

/** Color of a link to a page. The open one also has a bar, not only a color. */
const pageLinkColors = (isActive: boolean) =>
  isActive
    ? 'bg-surface-selected text-link shadow-[inset_3px_0_0_var(--color-accent)]'
    : 'text-foreground hover:bg-surface-hover';

interface ToolLinkProps {
  tool: ToolDefinition;
  onClick: () => void;
}

export function CollapsedToolLink({ tool, onClick }: ToolLinkProps) {
  const { locale } = useI18n();
  return (
    <Tooltip content={tool.title} position="right" nowrap>
      <NavLink
        to={buildLocalePath(locale, tool.path)}
        onClick={onClick}
        {...preloadOnIntent(tool.id)}
        aria-label={tool.title}
        className={({ isActive }) =>
          cn(
            'flex size-10 items-center justify-center rounded-md transition-colors duration-150',
            FOCUS_RING_INSET,
            pageLinkColors(isActive)
          )
        }
      >
        {tool.icon && <tool.icon aria-hidden className="size-5" />}
      </NavLink>
    </Tooltip>
  );
}

/** A link and, next to it, the button for favorites */
export function ToolRow({ tool, onClick }: ToolLinkProps) {
  const { locale, t } = useI18n();
  const { isFavorite, toggleFavorite } = useFavorites();
  const isStarred = isFavorite(tool.id);
  return (
    <li className="flex items-center gap-1">
      <NavLink
        to={buildLocalePath(locale, tool.path)}
        onClick={onClick}
        {...preloadOnIntent(tool.id)}
        className={({ isActive }) =>
          cn(
            'flex min-h-9 min-w-0 flex-1 items-center gap-3 rounded-md px-3 py-1 text-sm transition-colors duration-150 pointer-coarse:min-h-11',
            FOCUS_RING_INSET,
            pageLinkColors(isActive),
            isActive && 'font-medium'
          )
        }
      >
        {tool.icon && <tool.icon aria-hidden className="size-4 shrink-0" />}
        <span className="min-w-0 flex-1">{tool.title}</span>
        {tool.beta && <BetaBadge />}
      </NavLink>
      <IconButton
        size="sm"
        icon={Star}
        isFilled={isStarred}
        label={t(
          isStarred
            ? 'sidebar.removeToolFromFavorites'
            : 'sidebar.addToolToFavorites'
        ).replace('{tool}', tool.title)}
        onClick={() => toggleFavorite(tool.id)}
        className={cn('pointer-coarse:size-11', isStarred && 'text-link')}
      />
    </li>
  );
}

export function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-block rounded-sm py-1 underline-offset-2 hover:underline',
        FOCUS_RING
      )}
    >
      {children}
    </a>
  );
}
