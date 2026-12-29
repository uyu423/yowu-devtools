import type { ReactNode } from 'react';
import { Panel } from '@/components/common/Panel';
import { CopyButton } from '@/components/ui/CopyButton';
import { MethodBadge } from '@/components/ui/MethodBadge';
import { useI18n } from '@/hooks/useI18nHooks';
import type { CurlRequest } from '@/lib/curl/types';

interface RequestSummaryProps {
  request: CurlRequest;
  /** Shows the URL without percent-encoding */
  isDecoded: boolean;
  /** Buttons in the header */
  actions?: ReactNode;
}

/** Method and URL of the command */
export function RequestSummary({ request, isDecoded, actions }: RequestSummaryProps) {
  const { t } = useI18n();
  const url = (isDecoded && request.urlDecoded) || request.url;
  const rows = [
    {
      name: t('tool.curl.method'),
      value: request.method,
      message: t('tool.curl.copiedMethod'),
      content: <MethodBadge method={request.method} />,
    },
    {
      name: t('tool.curl.url'),
      value: url,
      message: t('tool.curl.copiedUrl'),
      content: (
        <span translate="no" className="font-mono [overflow-wrap:anywhere]">
          {url}
        </span>
      ),
    },
  ];

  return (
    <Panel
      title={t('tool.curl.requestSummary')}
      actions={actions}
      className="h-full"
      contentClassName="overflow-y-auto p-3"
    >
      <dl className="space-y-1">
        {rows.map(({ name, value, message, content }) => (
          <div key={name} className="flex items-start gap-2">
            <dt className="w-20 shrink-0 py-1.5 text-muted">{name}</dt>
            <dd className="min-w-0 flex-1 py-1.5">{content}</dd>
            <dd>
              <CopyButton
                size="sm"
                value={value}
                label={t('common.copyItem').replace('{name}', name)}
                message={message}
              />
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
