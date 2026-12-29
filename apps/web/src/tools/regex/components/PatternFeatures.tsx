import { Badge } from '@/components/ui/Badge';
import { Disclosure } from '@/components/ui/Disclosure';
import { useI18n } from '@/hooks/useI18nHooks';
import type { FeatureGroup } from '../features';

/** Explains the syntax and the flags that the pattern uses */
export function PatternFeatures({ groups }: { groups: FeatureGroup[] }) {
  const { t } = useI18n();
  if (groups.length === 0) return null;
  const count = groups.reduce((sum, { features }) => sum + features.length, 0);

  return (
    <Disclosure
      title={t('tool.regex.patternFeatures')}
      summary={<Badge>{count}</Badge>}
      headingLevel={2}
      contentClassName="space-y-4 text-sm"
    >
      {groups.map(({ category, features }) => (
        <section key={category}>
          <h3 className="font-semibold">{t(`tool.regex.spec${category}`)}</h3>
          <p className="text-muted">{t(`tool.regex.spec${category}Desc`)}</p>
          <ul className="mt-2 space-y-2 border-l border-line pl-3">
            {features.map((feature) => (
              <li key={feature}>
                <div className="font-medium">
                  {t(`tool.regex.pattern${feature}Name`)}
                </div>
                <div className="text-muted">
                  {t(`tool.regex.pattern${feature}Desc`)}
                </div>
                <div className="mt-1 rounded-sm bg-surface-muted px-2 py-1 font-mono text-xs [overflow-wrap:anywhere]">
                  {t(`tool.regex.pattern${feature}Example`)}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Disclosure>
  );
}
