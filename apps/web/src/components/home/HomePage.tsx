import {
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InstallPrompt } from '@/components/common/InstallPrompt';
import { Button } from '@/components/ui/Button';
import { buttonClasses, FOCUS_RING } from '@/components/ui/controlStyles';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { GithubIcon } from '@/components/ui/GithubIcon';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { isTouchDevice } from '@/lib/touch';
import { usePersonalTools } from '@/hooks/usePersonalTools';
import { useSidebarCollapse } from '@/hooks/useSidebarCollapse';
import { getHomeContent, REPOSITORY_URL } from '@/lib/homeContent';
import { buildLocalePath } from '@/lib/i18nUtils';
import { preloadOnIntent } from '@/lib/toolLoader';
import { searchTools } from '@/lib/toolSearch';
import { cn } from '@/lib/utils';
import { getToolI18nKey, tools } from '@/tools';
import type { ToolDefinition } from '@/tools/types';

const HEADING = 'mb-2 text-base font-semibold';
const TEXT_LINK = cn(
  'rounded-sm font-medium text-link underline-offset-2 hover:underline',
  FOCUS_RING
);

interface ToolCardProps {
  tool: ToolDefinition;
  summary: string;
}

/** The link fills the card, but its name is only that of the tool */
function ToolCard({ tool, summary }: ToolCardProps) {
  const { locale } = useI18n();
  return (
    <li className="relative flex items-start gap-3 rounded-lg border border-line bg-surface p-3 transition-colors duration-150 hover:bg-surface-hover has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus">
      {tool.icon && (
        <tool.icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
      )}
      <div className="min-w-0 text-sm">
        <Link
          to={buildLocalePath(locale, tool.path)}
          {...preloadOnIntent(tool.id)}
          className="font-medium outline-hidden after:absolute after:inset-0"
        >
          {tool.title}
        </Link>
        <p className="text-muted">{summary}</p>
      </div>
    </li>
  );
}

/** Favorites and recent tools: only their names, so that the groups stay near */
function PersonalSections() {
  const { locale, t } = useI18n();
  return usePersonalTools().map((list) => (
    <section key={list.labelKey}>
      <h2 className={HEADING}>{t(list.labelKey)}</h2>
      <ul className="flex flex-wrap gap-2">
        {list.tools.map((tool) => (
          <li key={tool.id}>
            <Link
              to={buildLocalePath(locale, tool.path)}
              {...preloadOnIntent(tool.id)}
              className={buttonClasses({}, 'px-3')}
            >
              {tool.icon && (
                <tool.icon aria-hidden className="size-4 shrink-0 text-muted" />
              )}
              {tool.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ));
}

export function HomePage() {
  const { locale, resources, t } = useI18n();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const { isCollapsed } = useSidebarCollapse();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLUListElement>(null);

  // The same content as in the HTML of the page
  const { title, intro, groups, about } = getHomeContent(
    resources,
    tools,
    getToolI18nKey
  );
  const isSearching = query.trim() !== '';
  const results = isSearching ? searchTools(query, t) : [];

  const openFirst = (event: SubmitEvent) => {
    event.preventDefault();
    if (results.length > 0) navigate(buildLocalePath(locale, results[0].path));
  };

  const showAll = () => {
    setQuery('');
    // "Show all" asks for the list, which the keyboard would cover
    if (!isTouchDevice()) inputRef.current?.focus();
  };

  /** Up and down between the field and the results */
  const moveFocus = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape' && isSearching) {
      event.preventDefault();
      showAll();
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || results.length === 0) return;
    const stops = [
      inputRef.current!,
      ...resultsRef.current!.querySelectorAll('a'),
    ];
    const current = stops.indexOf(event.target as HTMLInputElement);
    if (current < 0) return;
    event.preventDefault();
    stops[current + step]?.focus();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 text-foreground md:p-6">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1 max-w-prose text-muted">{intro}</p>
      </div>

      <div className="space-y-4" onKeyDown={moveFocus}>
        <form role="search" onSubmit={openFirst} className="max-w-xl">
          <Field label={t('toolSearch.label')}>
            <Input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('toolSearch.example')}
              isCode
              enterKeyHint="go"
            />
          </Field>
          {/* Always there, so that a new number is announced */}
          <div role="status" className="text-sm text-muted">
            {results.length > 0 && (
              <p className="mt-2">
                {t('toolSearch.found').replace(
                  '{count}',
                  String(results.length)
                )}
              </p>
            )}
            {isSearching && results.length === 0 && (
              <EmptyState>
                {t('toolSearch.empty').replace('{query}', () => query.trim())}
              </EmptyState>
            )}
          </div>
        </form>
        {isSearching && results.length === 0 && (
          <Button onClick={showAll}>{t('toolSearch.showAll')}</Button>
        )}
        {results.length > 0 && (
          // One column: up and down follow the order
          <ul
            ref={resultsRef}
            aria-label={t('toolSearch.label')}
            className="max-w-xl space-y-2"
          >
            {results.map((tool) => (
              <ToolCard
                key={tool.id}
                tool={tool}
                summary={t(`toolSummary.${getToolI18nKey(tool)}`)}
              />
            ))}
          </ul>
        )}
      </div>

      {!isSearching && (
        <>
          <PersonalSections />
          {groups.map((group) => (
            <section key={group.title}>
              <h2 className={HEADING}>{group.title}</h2>
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {group.tools.map(({ tool, summary }) => (
                  <ToolCard key={tool.id} tool={tool} summary={summary} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      {/* The open sidebar has it on large screens */}
      {(!isDesktop || isCollapsed) && (
        <InstallPrompt className="rounded-lg border border-line bg-surface p-3" />
      )}

      <section className="space-y-4 border-t border-line pt-6">
        <h2 className="text-base font-semibold">{about.title}</h2>
        <p className="max-w-prose text-muted">{about.text}</p>
        <ul className="max-w-prose list-disc space-y-2 pl-5 text-muted">
          {about.reasons.map(([name, text]) => (
            <li key={name}>
              <strong className="font-semibold text-foreground">{name}</strong>{' '}
              – {text}
            </li>
          ))}
        </ul>
        <p className="max-w-prose text-muted">{about.hosting}</p>
        <p>
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn('inline-flex flex-wrap items-center gap-2', TEXT_LINK)}
          >
            <GithubIcon aria-hidden className="size-4" />
            {about.source}
            {/* Has its height before it is loaded */}
            <img
              src="https://img.shields.io/github/stars/uyu423/yowu-devtools?style=flat-square"
              alt=""
              loading="lazy"
              height={20}
              className="h-5"
            />
          </a>
        </p>
      </section>
    </div>
  );
}
