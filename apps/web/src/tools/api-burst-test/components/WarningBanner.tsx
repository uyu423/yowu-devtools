import { useState, type ReactNode } from 'react';
import { AlertTriangle, Info, type LucideIcon } from 'lucide-react';
import { Disclosure } from '@/components/ui/Disclosure';
import { useI18n } from '@/hooks/useI18nHooks';
import { safeLocalStorage } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { HARD_LIMITS } from '../limits';

interface NoteProps {
  title: string;
  icon: LucideIcon;
  iconClassName: string;
  /** Holds "true" while the note is closed */
  storageKey: string;
  isOpenAtFirst: boolean;
  children: ReactNode;
}

/** Remembers whether the user has closed it */
function Note({
  title,
  icon: Icon,
  iconClassName,
  storageKey,
  isOpenAtFirst,
  children,
}: NoteProps) {
  const [isOpen, setIsOpen] = useState(() => {
    const isClosed = safeLocalStorage.read(storageKey);
    return isClosed === null ? isOpenAtFirst : isClosed !== 'true';
  });
  return (
    <Disclosure
      title={
        <>
          <Icon aria-hidden className={`size-4 shrink-0 ${iconClassName}`} />
          {title}
        </>
      }
      headingLevel={2}
      isOpen={isOpen}
      onToggle={(next) => {
        setIsOpen(next);
        safeLocalStorage.write(storageKey, String(!next));
      }}
      contentClassName="text-sm"
    >
      {children}
    </Disclosure>
  );
}

/** Rules for the use of the tool, and what its numbers are worth */
export function WarningBanner() {
  const { t } = useI18n();
  return (
    <div className="grid items-start gap-2 xl:grid-cols-2">
      <Note
        title={t('tool.apiBurstTest.warning.responsibleUse')}
        icon={AlertTriangle}
        iconClassName="text-warning-text"
        storageKey={STORAGE_KEYS.apiBurstTest.warningResponsibleDismissed}
        isOpenAtFirst
      >
        <p>{t('tool.apiBurstTest.warning.responsibleUseDesc')}</p>
      </Note>
      <Note
        title={t('tool.apiBurstTest.warning.browserLimitations')}
        icon={Info}
        iconClassName="text-info-text"
        storageKey={STORAGE_KEYS.apiBurstTest.warningLimitationsDismissed}
        isOpenAtFirst={false}
      >
        <ul className="list-disc space-y-1 pl-5">
          <li>
            {t('tool.apiBurstTest.warning.maxConnections')
              .replace('{max}', String(HARD_LIMITS.MAX_CONCURRENCY_HTTP1))
              .replace('{maxHttp2}', String(HARD_LIMITS.MAX_CONCURRENCY_HTTP2))}
          </li>
          <li>{t('tool.apiBurstTest.warning.performanceGap')}</li>
        </ul>
      </Note>
    </div>
  );
}
