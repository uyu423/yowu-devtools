import { FileNameFields } from '@/components/studio/FileNameFields';
import { NumberField } from '@/components/ui/NumberField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Slider } from '@/components/ui/Slider';
import { useI18n } from '@/hooks/useI18nHooks';
import { EXPORT_FORMATS } from '../constants';
import { buildOutputFileName } from '../formats';
import type { ExportFormat, ImageStudioState } from '../types';

type ExportState = Pick<
  ImageStudioState,
  'exportFormat' | 'exportQuality' | 'exportSuffix'
>;

interface ExportSettingsProps {
  settings: ExportState;
  /** What this browser can write */
  formats: ExportFormat[];
  /** Name of the open file */
  fileName: string;
  onChange: (change: Partial<ExportState>) => void;
}

export function ExportSettings({
  settings,
  formats,
  fileName,
  onChange,
}: ExportSettingsProps) {
  const { t } = useI18n();
  const { exportFormat, exportQuality, exportSuffix } = settings;
  const quality = {
    label: t('tool.imageStudio.export.quality'),
    min: 1,
    max: 100,
    value: exportQuality,
    onChange: (value: number) => onChange({ exportQuality: value }),
  };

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
            label: t(`common.imageFormat.${format}`),
            disabled: !formats.includes(format),
          }))}
        />
        {!formats.includes('webp') && (
          <p className="text-xs text-muted">
            {t('tool.imageStudio.export.webpNotSupported')}
          </p>
        )}
      </div>
      {exportFormat !== 'png' && (
        <div>
          <NumberField
            {...quality}
            help={t('tool.imageStudio.export.qualityTooltip')}
          />
          <Slider
            {...quality}
            formatValue={(value) => `${value}%`}
            className="mt-1"
          />
          <div aria-hidden className="flex justify-between text-xs text-muted">
            <span>{t('tool.imageStudio.export.smaller')}</span>
            <span>{t('tool.imageStudio.export.better')}</span>
          </div>
        </div>
      )}
      <FileNameFields
        suffix={exportSuffix}
        onSuffixChange={(suffix) => onChange({ exportSuffix: suffix })}
        fileName={buildOutputFileName(fileName, exportSuffix, exportFormat)}
      />
      <p className="text-xs text-muted">
        {t('tool.imageStudio.export.privacyDescription')}
      </p>
    </>
  );
}
