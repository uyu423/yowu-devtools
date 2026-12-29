import { useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import type { useCorsAllowlist } from '@/hooks/useCorsAllowlist';
import { useI18n } from '@/hooks/useI18nHooks';

interface AllowedOriginsProps {
  /** The one of the tool: a second `useCorsAllowlist` would not see its changes */
  allowlist: ReturnType<typeof useCorsAllowlist>;
}

/** Button and dialog for the origins whose requests go through the extension */
export function AllowedOrigins({ allowlist }: AllowedOriginsProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const origins = [...allowlist.allowedOrigins].sort();

  /** The removed button had the focus, which must not leave the dialog */
  const keepFocus = () => contentRef.current?.focus();

  return (
    <>
      <Button size="sm" icon={ShieldCheck} onClick={() => setIsOpen(true)}>
        {t('tool.apiTester.corsAllowedOrigins')}
      </Button>
      {isOpen && (
        <Dialog
          isOpen
          onClose={() => setIsOpen(false)}
          title={t('tool.apiTester.corsAllowedOrigins')}
          description={t('tool.apiTester.corsAllowedOriginsDesc')}
          footer={
            origins.length > 1 && (
              <Button
                onClick={() => {
                  allowlist.clearAllowlist();
                  keepFocus();
                }}
              >
                {t('tool.apiTester.corsClearAllowlist')}
              </Button>
            )
          }
        >
          <div ref={contentRef} tabIndex={-1} className="outline-hidden">
            {origins.length === 0 ? (
              <EmptyState>{t('tool.apiTester.corsNoAllowedOrigins')}</EmptyState>
            ) : (
              <ul className="divide-y divide-line">
                {origins.map((origin) => (
                  <li
                    key={origin}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <span className="min-w-0 font-mono text-sm [overflow-wrap:anywhere]">
                      {origin}
                    </span>
                    <Button
                      size="sm"
                      aria-label={t('tool.apiTester.corsRemoveOrigin').replace(
                        '{origin}',
                        () => origin
                      )}
                      onClick={() => {
                        allowlist.removeOrigin(origin);
                        keepFocus();
                      }}
                    >
                      {t('common.preset.remove')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
