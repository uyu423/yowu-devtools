import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Disclosure } from '@/components/ui/Disclosure';
import { useI18n } from '@/hooks/useI18nHooks';
import { detectPreflightTriggers, type PreflightTrigger } from '../preflight';
import type { ApiBurstTestState } from '../types';

/** Names the settings for which the browser sends an extra OPTIONS request */
export function PreflightWarning({ state }: { state: ApiBurstTestState }) {
  const { t } = useI18n();
  const triggers = detectPreflightTriggers(state);
  if (triggers.length === 0) return null;

  const describe = ({ type, header = '', value = '' }: PreflightTrigger) => {
    switch (type) {
      case 'method':
        return t('tool.apiBurstTest.warning.preflightMethod').replace(
          '{method}',
          () => value
        );
      case 'authorization':
        return t('tool.apiBurstTest.warning.preflightAuth');
      case 'custom-header':
        return t('tool.apiBurstTest.warning.preflightHeader').replace(
          '{header}',
          () => header
        );
      case 'content-type':
        return t(
          header
            ? 'tool.apiBurstTest.warning.preflightContentType'
            : 'tool.apiBurstTest.warning.preflightJsonBody'
        ).replace('{type}', () => value);
    }
  };

  return (
    <Disclosure
      title={
        <>
          <AlertTriangle
            aria-hidden
            className="size-4 shrink-0 text-warning-text"
          />
          {t('tool.apiBurstTest.warning.preflightWarning')}
        </>
      }
      summary={
        <Badge tone="warning">
          {t(
            triggers.length === 1
              ? 'tool.apiBurstTest.warning.preflightCountOne'
              : 'tool.apiBurstTest.warning.preflightCount'
          ).replace('{count}', String(triggers.length))}
        </Badge>
      }
      headingLevel={2}
      contentClassName="space-y-2 text-sm"
    >
      <p>{t('tool.apiBurstTest.warning.preflightDesc')}</p>
      <ul className="list-disc space-y-1 pl-5 [overflow-wrap:anywhere]">
        {triggers.map((trigger, index) => (
          <li key={index}>{describe(trigger)}</li>
        ))}
      </ul>
      <p className="text-muted">
        {t('tool.apiBurstTest.warning.preflightTip')}
      </p>
    </Disclosure>
  );
}
