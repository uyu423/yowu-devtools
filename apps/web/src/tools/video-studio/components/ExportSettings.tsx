import { FileNameFields } from '@/components/studio/FileNameFields';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useI18n } from '@/hooks/useI18nHooks';
import { EXPORT_FORMATS, QUALITY_PRESETS } from '../constants';
import { buildOutputFileName } from '../formats';
import { formatTime } from '../time';
import type { QualityPreset, VideoStudioState } from '../types';

const QUALITY_TEXTS: Record<QualityPreset, string> = {
  fast: 'common.videoQuality.fast',
  balanced: 'common.videoQuality.balanced',
  high: 'common.videoQuality.highQuality',
};

type ExportState = Pick<
  VideoStudioState,
  'exportFormat' | 'qualityPreset' | 'exportSuffix'
>;

interface ExportSettingsProps {
  settings: ExportState;
  /** Name of the open file */
  fileName: string;
  /** Length of the open video in seconds */
  duration: number;
  /** What trimming and cutting leave of it */
  outputDuration: number;
  onChange: (change: Partial<ExportState>) => void;
}

export function ExportSettings({
  settings,
  fileName,
  duration,
  outputDuration,
  onChange,
}: ExportSettingsProps) {
  const { t } = useI18n();
  const { exportFormat, qualityPreset, exportSuffix } = settings;
  return (
    <>
      <div className="space-y-1">
        <p className="text-sm font-medium">{t('common.studio.format')}</p>
        <SegmentedControl
          label={t('common.studio.format')}
          value={exportFormat}
          onChange={(format) => onChange({ exportFormat: format })}
          options={EXPORT_FORMATS.map((format) => ({
            value: format,
            label: t(`common.videoFormat.${format}`),
          }))}
        />
      </div>
      <div className="space-y-1">
        <OptionLabel
          tooltip={t('tool.videoStudio.export.qualityTooltip')}
          className="text-sm font-medium"
        >
          {t('tool.videoStudio.export.quality')}
        </OptionLabel>
        <SegmentedControl
          label={t('tool.videoStudio.export.quality')}
          value={qualityPreset}
          onChange={(quality) => onChange({ qualityPreset: quality })}
          options={QUALITY_PRESETS.map((quality) => ({
            value: quality,
            label: t(QUALITY_TEXTS[quality]),
          }))}
        />
        <p className="text-xs text-muted">
          {t(`${QUALITY_TEXTS[qualityPreset]}Desc`)}
        </p>
      </div>
      <FileNameFields
        suffix={exportSuffix}
        onSuffixChange={(suffix) => onChange({ exportSuffix: suffix })}
        fileName={buildOutputFileName(fileName, exportSuffix, exportFormat)}
      />
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
        <dt className="font-medium">
          {t('tool.videoStudio.trim.outputDuration')}
        </dt>
        <dd className="font-mono">{formatTime(outputDuration)}</dd>
        <dt className="text-muted">
          {t('tool.videoStudio.trim.originalDuration')}
        </dt>
        <dd className="font-mono text-muted">{formatTime(duration)}</dd>
      </dl>
      <div className="space-y-2 text-xs text-muted">
        <p>{t('tool.videoStudio.export.performanceDescription')}</p>
        <p>{t('tool.videoStudio.export.privacyDescription')}</p>
      </div>
    </>
  );
}
