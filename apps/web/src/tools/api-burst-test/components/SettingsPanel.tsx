import type { Ref } from 'react';
import { KeyValueEditor } from '@/components/common/KeyValueEditor';
import { Badge } from '@/components/ui/Badge';
import { Disclosure } from '@/components/ui/Disclosure';
import { useI18n } from '@/hooks/useI18nHooks';
import {
  COMMON_CONTENT_TYPES,
  COMMON_HEADERS,
  createKeyValueItem,
} from '@/lib/http/editableRequest';
import { HARD_LIMITS } from '../limits';
import { canHaveBody, getRowsInUse } from '../request';
import type { ApiBurstTestState } from '../types';
import { BodyEditor } from './BodyEditor';
import { LoadModeForm } from './LoadModeForm';
import { PreflightWarning } from './PreflightWarning';

interface SettingsPanelProps {
  state: ApiBurstTestState;
  onChange: (part: Partial<ApiBurstTestState>) => void;
  isLoadOpen: boolean;
  onLoadToggle: (isOpen: boolean) => void;
  concurrencyError?: string;
  concurrencyRef: Ref<HTMLInputElement>;
  isBodyOpen: boolean;
  onBodyToggle: (isOpen: boolean) => void;
  bodyError?: string;
  bodyRef: Ref<HTMLTextAreaElement>;
  disabled: boolean;
}

/** Load, parameters, headers and body */
export function SettingsPanel({
  state,
  onChange,
  isLoadOpen,
  onLoadToggle,
  concurrencyError,
  concurrencyRef,
  isBodyOpen,
  onBodyToggle,
  bodyError,
  bodyRef,
  disabled,
}:SettingsPanelProps) {
  const { t } = useI18n();
  const { url, method, params, headers, body } = state;
  const renderCount = (rows: ApiBurstTestState['params']) => {
    const count = getRowsInUse(rows).length;
    return count > 0 && <Badge>{count}</Badge>;
  };

  return (
    <div className="flex flex-col gap-2 xl:h-full xl:overflow-y-auto">
      {url.trim() && <PreflightWarning state={state} />}

      <Disclosure
        title={t('tool.apiBurstTest.loadConfig')}
        headingLevel={2}
        isOpen={isLoadOpen}
        onToggle={onLoadToggle}
      >
        <LoadModeForm
          state={state}
          onChange={onChange}
          concurrencyError={concurrencyError}
          concurrencyRef={concurrencyRef}
          disabled={disabled}
        />
      </Disclosure>

      <Disclosure
        title={t('tool.apiBurstTest.params')}
        headingLevel={2}
        summary={renderCount(params)}
      >
        <KeyValueEditor
          items={params}
          onChange={(rows) => onChange({ params: rows })}
          createItem={createKeyValueItem}
          keyLabel={t('common.keyValue.parameter')}
          addLabel={t('tool.apiBurstTest.addParam')}
          limit={{
            count: HARD_LIMITS.MAX_PARAMS,
            message: `${t('tool.apiBurstTest.maxParamsReached')} (${HARD_LIMITS.MAX_PARAMS})`,
          }}
          disabled={disabled}
        />
      </Disclosure>

      <Disclosure
        title={t('tool.apiBurstTest.headers')}
        headingLevel={2}
        summary={renderCount(headers)}
      >
        <KeyValueEditor
          items={headers}
          onChange={(rows) => onChange({ headers: rows })}
          createItem={createKeyValueItem}
          keyLabel={t('common.keyValue.header')}
          addLabel={t('tool.apiBurstTest.addHeader')}
          keySuggestions={COMMON_HEADERS}
          valueSuggestions={COMMON_CONTENT_TYPES}
          limit={{
            count: HARD_LIMITS.MAX_HEADERS,
            message: `${t('tool.apiBurstTest.maxHeadersReached')} (${HARD_LIMITS.MAX_HEADERS})`,
          }}
          disabled={disabled}
        />
      </Disclosure>

      <Disclosure
        title={t('tool.apiBurstTest.body.label')}
        headingLevel={2}
        isOpen={isBodyOpen}
        onToggle={onBodyToggle}
      >
        {canHaveBody(method) ? (
          <BodyEditor
            body={body}
            onChange={(next) => onChange({ body: next })}
            error={bodyError}
            textRef={bodyRef}
            disabled={disabled}
          />
        ) : (
          <p className="text-sm text-muted">
            {t('tool.apiBurstTest.body.notSupported')}
          </p>
        )}
      </Disclosure>
    </div>
  );
}
