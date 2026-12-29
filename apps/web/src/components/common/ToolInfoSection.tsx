import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18nHooks';
import { buildLocalePath } from '@/lib/i18nUtils';
import { getToolInfoFile, type ToolInfo } from '@/lib/toolInfo';

const HEADING = 'mb-3 text-base font-semibold text-gray-900 dark:text-white';

/**
 * Features and related tools below a tool: the same content as in the HTML of
 * the page. Tools fill at least the visible area, so this starts below it.
 */
export function ToolInfoSection({ toolId }: { toolId: string }) {
  const { locale } = useI18n();
  const url = `/${getToolInfoFile(locale, toolId)}`;
  const [loaded, setLoaded] = useState<{ url: string; info: ToolInfo | null }>();

  useEffect(() => {
    const controller = new AbortController();
    const load = async (): Promise<ToolInfo | null> => {
      try {
        const response = await fetch(url, { signal: controller.signal });
        return response.ok ? await response.json() : null;
      } catch {
        return null;
      }
    };
    void load().then((info) => {
      if (!controller.signal.aborted) setLoaded({ url, info });
    });
    return () => controller.abort();
  }, [url]);

  const info = loaded?.url === url ? loaded.info : undefined;
  // The tool works without this content
  if (info === null) return null;

  return (
    // Has its height from the start: otherwise the scrollbar would appear with
    // the content and make the tool narrower
    <div className="min-h-80 border-t border-gray-200 text-sm text-gray-600 dark:border-gray-800 dark:text-gray-400">
      {info && (
        <div className="mx-auto grid max-w-5xl gap-8 break-words p-4 md:grid-cols-2 md:p-6">
          <section className="min-w-0">
            <h2 className={HEADING}>{info.features.title}</h2>
            <ul className="list-disc space-y-2 pl-5">
              {info.features.items.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </section>
          <section className="min-w-0">
            <h2 className={HEADING}>{info.relatedTools.title}</h2>
            <ul className="space-y-3">
              {info.relatedTools.items.map(({ path, title, description }) => (
                <li key={path}>
                  <Link
                    to={buildLocalePath(locale, path)}
                    className="inline-block rounded py-0.5 font-medium text-blue-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400"
                  >
                    {title}
                  </Link>
                  <p>{description}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
