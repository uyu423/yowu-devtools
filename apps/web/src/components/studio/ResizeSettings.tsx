import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { Field } from '@/components/ui/Field';
import { NumberField } from '@/components/ui/NumberField';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/hooks/useI18nHooks';
import type { Size } from './cropArea';

const MODES = ['contain', 'cover', 'stretch'] as const;

/** The part of the state of a studio that this step has */
interface ResizeState {
  resizeWidth: number;
  resizeHeight: number;
  resizeLockAspect: boolean;
  resizeMode: (typeof MODES)[number];
}

interface ResizeSettingsProps {
  settings: ResizeState;
  /** Gets everything that one action of the user changes */
  onChange: (change: Partial<ResizeState>) => void;
  /** Size of the picture */
  source: Size;
  /** Largest size of the result */
  max: Size;
  presets: readonly (Size & { label: string })[];
  /** To a size that the result can have. A typed one is rounded after typing. */
  roundSize?: (size: number) => number;
  /** More options */
  children?: ReactNode;
}

export function ResizeSettings({
  settings,
  onChange,
  source,
  max,
  presets,
  roundSize = Math.round,
  children,
}: ResizeSettingsProps) {
  const { t } = useI18n();
  const { resizeWidth, resizeHeight, resizeLockAspect, resizeMode } = settings;
  const min = roundSize(1);
  const fit = (size: number, limit: number) =>
    Math.min(limit, Math.max(min, roundSize(size)));

  const changeSize = ({ width, height }: Size) =>
    onChange({
      resizeWidth: roundSize(width),
      resizeHeight: roundSize(height),
    });
  // A blur of the field, which has already applied the typed number
  const finishTyping = () => {
    if (
      roundSize(resizeWidth) !== resizeWidth ||
      roundSize(resizeHeight) !== resizeHeight
    ) {
      changeSize({ width: resizeWidth, height: resizeHeight });
    }
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-3" onBlur={finishTyping}>
        <NumberField
          label={t('common.studio.width')}
          min={min}
          max={max.width}
          value={resizeWidth}
          onChange={(width) =>
            onChange({
              resizeWidth: width,
              ...(resizeLockAspect && {
                resizeHeight: fit(
                  (width * source.height) / source.width,
                  max.height
                ),
              }),
            })
          }
        />
        <NumberField
          label={t('common.studio.height')}
          min={min}
          max={max.height}
          value={resizeHeight}
          onChange={(height) =>
            onChange({
              resizeHeight: height,
              ...(resizeLockAspect && {
                resizeWidth: fit(
                  (height * source.width) / source.height,
                  max.width
                ),
              }),
            })
          }
        />
      </div>
      <CheckboxWithLabel
        label={t('common.studio.lockAspect')}
        checked={resizeLockAspect}
        onChange={(checked) => onChange({ resizeLockAspect: checked })}
      />
      <div
        role="group"
        aria-label={t('common.studio.resizePresets')}
        className="space-y-2"
      >
        <p className="text-sm font-medium">{t('common.studio.resizePresets')}</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => changeSize(source)}>
            {t('common.studio.useOriginal').replace(
              '{size}',
              `${source.width} × ${source.height}`
            )}
          </Button>
          {presets.map((preset) => (
            <Button
              key={preset.label}
              size="sm"
              onClick={() => changeSize(preset)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>
      <Field
        label={t('common.studio.resizeMode')}
        help={t('common.studio.resizeModeHelp')}
        hint={t(`common.resizeMode.${resizeMode}Desc`)}
      >
        <Select
          size="md"
          value={resizeMode}
          onChange={(mode) => onChange({ resizeMode: mode })}
          options={MODES.map((mode) => ({
            value: mode,
            label: t(`common.resizeMode.${mode}`),
          }))}
        />
      </Field>
      {children}
    </>
  );
}
