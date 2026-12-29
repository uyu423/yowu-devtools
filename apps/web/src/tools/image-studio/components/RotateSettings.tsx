import { RotateCcw, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useI18n } from '@/hooks/useI18nHooks';
import { ROTATIONS } from '../constants';
import type { Orientation } from '../types';

interface RotateSettingsProps {
  settings: Orientation;
  onChange: (change: Partial<Orientation>) => void;
}

export function RotateSettings({ settings, onChange }: RotateSettingsProps) {
  const { t } = useI18n();
  const { rotation, flipHorizontal, flipVertical } = settings;
  /** `turns` by 90 degrees clockwise */
  const rotate = (turns: number) =>
    onChange({
      rotation: ROTATIONS[(ROTATIONS.indexOf(rotation) + turns) % 4],
    });

  return (
    <>
      <div className="space-y-2">
        <p className="text-sm font-medium">
          {t('tool.imageStudio.rotate.rotation')}
        </p>
        <SegmentedControl
          label={t('tool.imageStudio.rotate.rotation')}
          size="sm"
          value={String(rotation)}
          onChange={(value) =>
            onChange({
              rotation: ROTATIONS.find((angle) => String(angle) === value),
            })
          }
          options={ROTATIONS.map((angle) => ({
            value: String(angle),
            label: `${angle}°`,
          }))}
        />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={RotateCcw} onClick={() => rotate(3)}>
            {t('tool.imageStudio.rotate.rotateLeft')}
          </Button>
          <Button size="sm" icon={RotateCw} onClick={() => rotate(1)}>
            {t('tool.imageStudio.rotate.rotateRight')}
          </Button>
        </div>
      </div>
      <div
        role="group"
        aria-label={t('tool.imageStudio.rotate.flip')}
        className="space-y-1"
      >
        <p className="text-sm font-medium">{t('tool.imageStudio.rotate.flip')}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <CheckboxWithLabel
            label={t('tool.imageStudio.rotate.horizontal')}
            checked={flipHorizontal}
            onChange={(checked) => onChange({ flipHorizontal: checked })}
          />
          <CheckboxWithLabel
            label={t('tool.imageStudio.rotate.vertical')}
            checked={flipVertical}
            onChange={(checked) => onChange({ flipVertical: checked })}
          />
        </div>
      </div>
      <Button
        size="sm"
        onClick={() =>
          onChange({ rotation: 0, flipHorizontal: false, flipVertical: false })
        }
      >
        {t('tool.imageStudio.rotate.resetTransform')}
      </Button>
    </>
  );
}
