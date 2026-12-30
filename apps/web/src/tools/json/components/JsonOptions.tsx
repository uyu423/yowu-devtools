import { Infinity as InfinityIcon, ListTree, Rows4, Text } from 'lucide-react';
import { ActionBar } from '@/components/common/ActionBar';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { IconButton } from '@/components/ui/IconButton';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import { useI18n } from '@/hooks/useI18nHooks';
import type { JsonToolState } from '../state';

export function JsonOptions({
  state,
  isSorting,
  onChange,
}: {
  state: JsonToolState;
  /** The checkbox is checked or unchecked, the result does not follow it yet */
  isSorting: boolean;
  onChange: (patch: Partial<JsonToolState>) => void;
}) {
  const { t } = useI18n();
  const expandLevel = state.expandLevel ?? Infinity;

  return (
    <ActionBar className="shrink-0 gap-x-4 gap-y-2 p-2">
      <SegmentedControl
        label={t('common.view')}
        size="sm"
        options={[
          {
            value: 'tree',
            label: t('tool.json.viewTree'),
            icon: <ListTree aria-hidden className="size-4" />,
          },
          {
            value: 'pretty',
            label: t('tool.json.viewPretty'),
            icon: <Rows4 aria-hidden className="size-4" />,
          },
          {
            value: 'minified',
            label: t('tool.json.viewMinified'),
            icon: <Text aria-hidden className="size-4" />,
          },
        ]}
        value={state.viewMode}
        onChange={(viewMode) => onChange({ viewMode })}
      />
      <div className="flex items-center gap-2">
        <OptionLabel tooltip={t('tool.json.indentTooltip')}>
          {t('common.indent')}
        </OptionLabel>
        <Select
          label={t('common.indent')}
          value={String(state.indent) as '2' | '4'}
          onChange={(val) => onChange({ indent: Number(val) as 2 | 4 })}
          options={[
            { value: '2', label: t('common.spaces2') },
            { value: '4', label: t('common.spaces4') },
          ]}
        />
      </div>
      <CheckboxWithLabel
        checked={state.sortKeys}
        onChange={(checked) => onChange({ sortKeys: checked })}
        isLoading={isSorting}
        label={t('tool.json.sortKeys')}
        help={t('tool.json.sortKeysTooltip')}
      />
      <div className="flex flex-wrap items-center gap-x-2">
        <OptionLabel tooltip={t('tool.json.treeDepthTooltip')}>
          {t('tool.json.treeDepth')}
        </OptionLabel>
        <Slider
          label={t('tool.json.treeDepth')}
          min={1}
          max={6}
          value={Math.min(expandLevel, 6)}
          // Also while dragging: the tree and the number beside it follow
          onDrag={(level) => onChange({ expandLevel: level })}
          onChange={(level) => onChange({ expandLevel: level })}
          className="w-24"
        />
        <span className="min-w-[2ch] text-right text-xs text-muted tabular-nums">
          {expandLevel === Infinity ? '∞' : expandLevel}
        </span>
        <IconButton
          icon={InfinityIcon}
          size="sm"
          label={
            expandLevel === Infinity
              ? t('tool.json.setToLevel').replace('{n}', '6')
              : t('tool.json.expandAllLevels')
          }
          onClick={() => onChange({ expandLevel: expandLevel === Infinity ? 6 : null })}
        />
      </div>
    </ActionBar>
  );
}
