import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18nHooks';
import { buildLocalePath } from '@/lib/i18nUtils';
import { getToolInfoFile, type ToolInfo } from '@/lib/toolInfo';

const HEADING = 'mb-3 text-base font-semibold text-foreground';
const SUBHEADING = 'mb-1 font-medium text-foreground';

/** Same elements and order as helpContent() in site-files.ts */
function ToolHelpSections({ help }: { help: NonNullable<ToolInfo['help']> }) {
  const { titles, about, steps, examples, questions } = help;
  return (
    <>
      <section className="min-w-0 leading-relaxed">
        <h2 className={HEADING}>{titles.about}</h2>
        <p>{about}</p>
      </section>
      <section className="min-w-0 leading-relaxed">
        <h2 className={HEADING}>{titles.steps}</h2>
        <ol className="list-decimal space-y-2 pl-5">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <section className="min-w-0 leading-relaxed">
        <h2 className={HEADING}>{titles.examples}</h2>
        <div className="space-y-6">
          {examples.map(({ title, text, values }) => (
            <div key={title}>
              <h3 className={SUBHEADING}>{title}</h3>
              <p>{text}</p>
              <dl className="mt-2 space-y-2">
                {values.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs font-medium">{label}</dt>
                    <dd>
                      <code className="mt-0.5 block whitespace-pre-wrap rounded-sm bg-surface-muted px-2 py-1 font-mono text-xs leading-relaxed text-foreground [overflow-wrap:anywhere]">
                        {value}
                      </code>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>
      <section className="min-w-0 leading-relaxed">
        <h2 className={HEADING}>{titles.questions}</h2>
        <div className="space-y-4">
          {questions.map(({ question, answer }) => (
            <div key={question}>
              <h3 className={SUBHEADING}>{question}</h3>
              <p>{answer}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/**
 * Help, features and related tools below a tool: the same content as in the
 * HTML of the page. Tools fill at least the visible area, so this starts below it.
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
    <div className="min-h-80 border-t border-line text-sm text-muted">
      {info && (
        <div className="mx-auto grid max-w-5xl gap-8 break-words p-4 md:grid-cols-2 md:p-6">
          {info.help && <ToolHelpSections help={info.help} />}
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
                    className="inline-block rounded-sm py-0.5 font-medium text-link underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
