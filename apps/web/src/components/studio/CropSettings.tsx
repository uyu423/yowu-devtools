import { useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { NumberField } from '@/components/ui/NumberField';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/hooks/useI18nHooks';
import {
  fitToRatio,
  getFullArea,
  getMinSize,
  getRatio,
  setAreaValue,
  type CropArea,
  type Size,
} from './cropArea';

interface CropSettingsProps<Ratio extends string> {
  /** "free", "custom" or ratios such as "16:9" */
  ratios: readonly Ratio[];
  ratio: Ratio;
  customRatio?: Size;
  /** Null as long as there is no picture */
  area: CropArea | null;
  /** Size of the picture */
  source: Size;
  /** Gets everything that one action of the user changes */
  onChange: (change: {
    ratio?: Ratio | 'free';
    customRatio?: Size;
    area?: CropArea;
  }) => void;
}

/** Fields for a selection that `CropOverlay` shows in the preview */
export function CropSettings<Ratio extends string>({
  ratios,
  ratio,
  customRatio = { width: 1, height: 1 },
  area,
  source,
  onChange,
}: CropSettingsProps<Ratio>) {
  const { t } = useI18n();
  // The last selection made by a ratio, and the one it was made from. Trying several
  // ratios, or typing one digit by digit, must not shrink the selection step by step.
  const fitted = useRef<{ from: CropArea; to: CropArea } | null>(null);

  const fit = (value: number | undefined) => {
    if (!area || !value) return {};
    const from = fitted.current?.to === area ? fitted.current.from : area;
    const to = fitToRatio(from, value, source);
    fitted.current = { from, to };
    return { area: to };
  };
  const changeCustomRatio = (side: Partial<Size>) => {
    const next = { ...customRatio, ...side };
    onChange({ customRatio: next, ...fit(next.width / next.height) });
  };

  const getRatioLabel = (name: string) => {
    if (name === 'free' || name === 'custom') {
      return t(`common.aspectRatio.${name}`);
    }
    return name === '1:1' ? `1:1 (${t('common.aspectRatio.square')})` : name;
  };

  const { x, y, width, height } = area ?? getFullArea(source);
  const min = getMinSize(source);
  const numbers = [
    { key: 'x', label: 'X (px)', value: x, min: 0, max: source.width - min.width },
    { key: 'y', label: 'Y (px)', value: y, min: 0, max: source.height - min.height },
    {
      key: 'width',
      label: t('common.studio.width'),
      value: width,
      min: min.width,
      max: source.width - Math.round(x),
    },
    {
      key: 'height',
      label: t('common.studio.height'),
      value: height,
      min: min.height,
      max: source.height - Math.round(y),
    },
  ] as const;

  return (
    <>
      <Field
        label={t('common.studio.aspectRatio')}
        help={t('common.studio.aspectRatioHelp')}
      >
        <Select<Ratio>
          size="md"
          value={ratio}
          options={ratios.map((name) => ({
            value: name,
            label: getRatioLabel(name),
          }))}
          onChange={(name) =>
            onChange({ ratio: name, ...fit(getRatio(name, customRatio)) })
          }
        />
      </Field>
      {ratio === 'custom' && (
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label={t('common.studio.ratioWidth')}
            min={1}
            max={100}
            value={customRatio.width}
            onChange={(value) => changeCustomRatio({ width: value })}
          />
          <NumberField
            label={t('common.studio.ratioHeight')}
            min={1}
            max={100}
            value={customRatio.height}
            onChange={(value) => changeCustomRatio({ height: value })}
          />
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        {numbers.map(({ key, value, ...field }) => (
          <NumberField
            {...field}
            key={key}
            value={Math.round(value)}
            disabled={!area}
            onChange={(next) =>
              area && onChange({ area: setAreaValue(area, key, next, source) })
            }
          />
        ))}
      </div>
      <Button
        size="sm"
        disabled={!area}
        onClick={() => onChange({ ratio: 'free', area: getFullArea(source) })}
      >
        {t('common.studio.selectAll')}
      </Button>
      <p className="text-xs text-muted">{t('common.studio.cropHint')}</p>
    </>
  );
}
