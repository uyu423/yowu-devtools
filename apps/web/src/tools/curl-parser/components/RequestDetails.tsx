import type { ReactNode } from 'react';
import { IssueList } from '@/components/common/IssueList';
import { KeyValueTable, type KeyValueRow } from '@/components/common/KeyValueTable';
import { isJsonDocument } from '@/lib/isJsonDocument';
import { OpenInJsonButton } from '@/components/common/OpenInJsonButton';
import { Panel } from '@/components/common/Panel';
import { Badge } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { Disclosure } from '@/components/ui/Disclosure';
import { useI18n } from '@/hooks/useI18nHooks';
import { describeCurlWarning } from '@/lib/curl/describeCurlWarning';
import { formatNumber } from '@/lib/format';
import type { CurlBody, CurlCookies, CurlOptions, CurlParseResult } from '@/lib/curl/types';

const formatPair = ({ key, value }: KeyValueRow) => `${key}=${value}`;
const formatHeader = ({ key, value }: KeyValueRow) => `${key}: ${value}`;

interface PairsPanelProps {
  title: string;
  rows: KeyValueRow[];
  formatRow: (row: KeyValueRow) => string;
  /** Toast after a row was copied, with {key} */
  copyMessage: string;
  copyAll?: { value: string; label: string; message: string };
  children?: ReactNode;
}

/** One part of the request with its rows */
function PairsPanel({ title, rows, formatRow, copyMessage, copyAll, children }: PairsPanelProps) {
  const { locale } = useI18n();
  return (
    <Panel
      title={title}
      summary={<Badge>{formatNumber(rows.length, locale)}</Badge>}
      actions={copyAll && <CopyButton size="sm" {...copyAll} />}
      contentClassName=""
    >
      {children}
      <KeyValueTable
        label={title}
        rows={rows}
        formatRow={formatRow}
        copyMessage={copyMessage}
      />
    </Panel>
  );
}

type SwitchableRow = KeyValueRow & { enabled: boolean };

/** Parameters and headers can be switched off; "Copy all" leaves these out */
function useSwitchableRows(items: SwitchableRow[]) {
  const { t } = useI18n();
  return {
    rows: items.map(({ key, value, enabled }) => ({
      key,
      value,
      note: enabled ? undefined : t('common.keyValue.disabled'),
    })),
    enabled: items.filter((item) => item.enabled),
  };
}

export function QueryPanel({ params }: { params: SwitchableRow[] }) {
  const { t } = useI18n();
  const { rows, enabled } = useSwitchableRows(params);
  return (
    <PairsPanel
      title={t('tool.curl.queryParams')}
      rows={rows}
      formatRow={formatPair}
      copyMessage={t('tool.curl.copiedParam')}
      copyAll={{
        value: enabled
          .map(({ key, value }) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
          .join('&'),
        label: t('tool.curl.copyAllParams'),
        message: t('tool.curl.copiedAllParams'),
      }}
    />
  );
}

export function HeadersPanel({ headers }: { headers: SwitchableRow[] }) {
  const { t } = useI18n();
  const { rows, enabled } = useSwitchableRows(headers);
  return (
    <PairsPanel
      title={t('tool.curl.headers')}
      rows={rows}
      formatRow={formatHeader}
      copyMessage={t('tool.curl.copiedHeader')}
      copyAll={{
        value: enabled.map(formatHeader).join('\n'),
        label: t('tool.curl.copyAllHeaders'),
        message: t('tool.curl.copiedAllHeaders'),
      }}
    />
  );
}

export function CookiesPanel({ cookies }: { cookies: Pick<CurlCookies, 'raw' | 'items'> }) {
  const { t, locale } = useI18n();
  const length = formatNumber(cookies.raw.length, locale);
  return (
    <PairsPanel
      title={t('tool.curl.cookies')}
      rows={cookies.items}
      formatRow={formatPair}
      copyMessage={t('tool.curl.copiedCookie')}
      copyAll={{
        value: cookies.raw,
        label: t('tool.curl.copyAllCookies'),
        message: t('tool.curl.copiedAllCookies'),
      }}
    >
      <Disclosure
        title={t('tool.curl.raw')}
        summary={
          <span className="text-xs font-normal text-muted">
            {t('tool.curl.charCount').replace('{n}', length)}
          </span>
        }
        className="rounded-none border-0 border-b"
      >
        <code translate="no" className="text-sm [overflow-wrap:anywhere]">
          {cookies.raw}
        </code>
      </Disclosure>
    </PairsPanel>
  );
}

export function BodyPanel({ body }: { body: CurlBody }) {
  const { t } = useI18n();
  const title = `${t('tool.curl.body')} (${body.kind})`;

  if (body.kind === 'json' || body.kind === 'text') {
    const text = body.text ?? '';
    return (
      <Panel
        title={title}
        actions={
          <>
            {(body.kind === 'json' || isJsonDocument(text)) && text && (
              <OpenInJsonButton value={text} />
            )}
            <CopyButton
              size="sm"
              value={text}
              label={t('tool.curl.copyBody')}
              message={t('tool.curl.copiedBody')}
            />
          </>
        }
      >
        <pre
          translate="no"
          className="font-mono whitespace-pre-wrap [overflow-wrap:anywhere]"
        >
          {text}
        </pre>
      </Panel>
    );
  }

  const rows: KeyValueRow[] | undefined =
    body.kind === 'urlencoded'
      ? body.urlencodedItems
      : body.multipartItems?.map((item) =>
          item.kind === 'field'
            ? item
            : {
                key: item.key,
                value: '',
                note: t('tool.curl.file'),
                warning: `@${item.path} (${t('tool.curl.unsupportedFileNote')})`,
              }
        );
  if (!rows) return null;
  return (
    <PairsPanel
      title={title}
      rows={rows}
      formatRow={formatPair}
      copyMessage={t('tool.curl.copiedBodyField')}
    />
  );
}

export function OptionsPanel({ options }: { options: CurlOptions }) {
  const { t } = useI18n();
  const rows = [
    options.followRedirects && ['-L', t('tool.curl.followRedirects')],
    options.insecureTLS && ['-k', t('tool.curl.insecureTLSBrowser')],
    options.compressed && ['--compressed', t('tool.curl.compressed')],
    // The password is a secret: it stays in the command
    options.basicAuth && ['-u', `${t('tool.curl.basicAuth')}: ${options.basicAuth.user}`],
  ].filter((row) => Array.isArray(row));
  if (rows.length === 0) return null;

  return (
    <Panel title={t('tool.curl.options')}>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
        {rows.map(([option, meaning]) => (
          <div key={option} className="contents">
            <dt className="font-mono">{option}</dt>
            <dd className="[overflow-wrap:anywhere] text-muted">{meaning}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/** Everything about the command apart from method and URL */
export function RequestDetails({ result: { request, warnings } }: { result: CurlParseResult }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-4">
      <IssueList
        title={t('tool.curl.warnings')}
        issues={warnings.map((warning, index) => ({
          id: String(index),
          text: describeCurlWarning(warning, t),
        }))}
      />
      {request.query.length > 0 && <QueryPanel params={request.query} />}
      {request.headers.length > 0 && <HeadersPanel headers={request.headers} />}
      {request.cookies && <CookiesPanel cookies={request.cookies} />}
      {request.body && request.body.kind !== 'none' && <BodyPanel body={request.body} />}
      <OptionsPanel options={request.options} />
    </div>
  );
}
