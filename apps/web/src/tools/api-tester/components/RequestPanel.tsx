import { KeyValueEditor } from '@/components/common/KeyValueEditor';
import { Badge } from '@/components/ui/Badge';
import { Disclosure } from '@/components/ui/Disclosure';
import { useI18n } from '@/hooks/useI18nHooks';
import {
  canHaveBody,
  COMMON_CONTENT_TYPES,
  COMMON_HEADERS,
  createKeyValueItem,
} from '@/lib/http/editableRequest';
import type { ApiTesterState, KeyValueItem } from '../types';
import { buildUrlWithParams } from '../utils';
import { BodyEditor } from './BodyEditor';

const countInUse = (rows: KeyValueItem[]) =>
  rows.filter((row) => row.enabled && row.key).length;

interface RequestPanelProps {
  state: ApiTesterState;
  onChange: (part: Partial<ApiTesterState>) => void;
  disabled: boolean;
}

/** Parameters, headers and body of the request */
export function RequestPanel({ state, onChange, disabled }: RequestPanelProps) {
  const { t } = useI18n();
  const { method, url, queryParams, headers, body } = state;

  // A query in the URL field follows the rows
  const changeParams = (rows: KeyValueItem[]) =>
    onChange({
      queryParams: rows,
      url: url.includes('?') ? buildUrlWithParams(url, rows) : url,
    });

  return (
    <div className="flex flex-col gap-2 xl:h-full xl:overflow-y-auto">
      <Disclosure
        title={t('tool.apiTester.queryParams')}
        headingLevel={2}
        summary={<Badge>{countInUse(queryParams)}</Badge>}
        defaultOpen
      >
        <KeyValueEditor
          items={queryParams}
          onChange={changeParams}
          createItem={createKeyValueItem}
          keyLabel={t('common.keyValue.parameter')}
          disabled={disabled}
        />
      </Disclosure>

      <Disclosure
        title={t('tool.apiTester.headers')}
        headingLevel={2}
        summary={<Badge>{countInUse(headers)}</Badge>}
      >
        <KeyValueEditor
          items={headers}
          onChange={(rows) => onChange({ headers: rows })}
          createItem={createKeyValueItem}
          keyLabel={t('common.keyValue.header')}
          keySuggestions={COMMON_HEADERS}
          valueSuggestions={COMMON_CONTENT_TYPES}
          disabled={disabled}
        />
      </Disclosure>

      {canHaveBody(method) && (
        <Disclosure
          title={t('tool.apiTester.requestBody')}
          headingLevel={2}
          defaultOpen
        >
          <BodyEditor
            body={body}
            onChange={(next) => onChange({ body: next })}
            disabled={disabled}
          />
        </Disclosure>
      )}
    </div>
  );
}
