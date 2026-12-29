import { useMemo } from 'react';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { KeyField } from '@/components/common/KeyField';
import { Panel } from '@/components/common/Panel';
import { ResultPanel } from '@/components/common/ResultPanel';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Field } from '@/components/ui/Field';
import { Select, type SelectOption } from '@/components/ui/Select';
import { useToolSetup } from '@/hooks/useToolSetup';
import { encodeJwt, selectAlgorithm, type EncodeError } from './encode';
import { DEFAULT_STATE, type JwtEncoderState } from './state';

const ERROR_TEXTS: Record<EncodeError, string> = {
  header: 'tool.jwtEncoder.invalidHeaderJson',
  payload: 'tool.jwtEncoder.invalidPayloadJson',
  algorithm: 'tool.jwtEncoder.unsupportedAlgorithm',
  secretKey: 'tool.jwtEncoder.secretKeyRequired',
};

export function JwtEncoderTool() {
  const {
    state,
    updateState,
    resetState,
    keyMemory,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<JwtEncoderState>('jwt-encoder', 'jwtEncoder', DEFAULT_STATE, {
    // The payload can have personal data
    isSensitive: true,
    keyField: 'secretKey',
  });

  const { algorithm, isSupported, needsKey, token, error } = useMemo(
    () => encodeJwt(state),
    [state]
  );

  const options: SelectOption[] = [
    { value: 'none', label: t('tool.jwtEncoder.noneUnsigned') },
    { value: 'HS256', label: 'HS256' },
    { value: 'HS384', label: 'HS384' },
    { value: 'HS512', label: 'HS512' },
  ];
  if (!isSupported) {
    options.unshift({ value: algorithm, label: algorithm, disabled: true });
  }

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.jwtEncoder.title')}
        description={t('tool.jwtEncoder.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        <div className="grid gap-4 xl:grid-cols-2">
          <EditorPanel
            title={t('tool.jwtEncoder.headerJson')}
            titleTooltip={t('tool.jwtEncoder.headerJsonTooltip')}
            value={state.headerJson}
            onChange={(headerJson) => updateState({ headerJson })}
            placeholder='{"alg":"HS256","typ":"JWT"}'
            className="h-32 xl:h-40"
            status={
              error === 'header' || error === 'algorithm' ? 'error' : 'default'
            }
          />
          <EditorPanel
            title={t('tool.jwtEncoder.payloadJson')}
            titleTooltip={t('tool.jwtEncoder.payloadJsonTooltip')}
            value={state.payloadJson}
            onChange={(payloadJson) => updateState({ payloadJson })}
            placeholder='{"sub":"1234567890","name":"John Doe"}'
            className="h-36 xl:h-40"
            status={error === 'payload' ? 'error' : 'default'}
          />
        </div>

        <Panel contentClassName="grid gap-4 p-3 md:grid-cols-[14rem_minmax(0,1fr)]">
          <Field
            label={t('tool.jwtEncoder.algorithm')}
            help={t('tool.jwtEncoder.algorithmTooltip')}
            hint={t('tool.jwtEncoder.algorithmNote')}
          >
            <Select
              value={algorithm}
              onChange={(selected) =>
                updateState(
                  selectAlgorithm(
                    state.headerJson,
                    selected as JwtEncoderState['algorithm']
                  )
                )
              }
              options={options}
              size="md"
            />
          </Field>
          {needsKey && (
            <KeyField
              label={t('tool.jwtEncoder.secretKey')}
              help={t('tool.jwtEncoder.secretKeyTooltip')}
              value={state.secretKey}
              onChange={(secretKey) => updateState({ secretKey })}
              placeholder={t('tool.jwtEncoder.secretKeyPlaceholder')}
              memory={keyMemory}
            />
          )}
        </Panel>

        {/* One height for error and token, so that the ad below stays */}
        <div className="h-36 xl:h-40">
          {error && (
            <ErrorBanner
              message={t(ERROR_TEXTS[error]).replace('{alg}', () => algorithm)}
            />
          )}
          {token && (
            <ResultPanel
              title={t('tool.jwtEncoder.encodedJwtToken')}
              value={token}
              copyMessage={t('common.copiedToClipboard')}
              className="h-full"
            />
          )}
        </div>
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
}
