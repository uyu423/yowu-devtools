import {
  PipelinePresetDialog,
  type PipelinePresetDialogProps,
} from '@/components/common/PipelinePresetDialog';
import type { VideoPipelinePreset } from '../hooks/usePipelinePresets';

type Settings = VideoPipelinePreset['settings'];

const getSteps = (settings: Settings) => [
  ...(settings.trimEnabled ? ['Trim'] : []),
  ...(settings.cutEnabled ? ['Cut'] : []),
  ...(settings.cropEnabled ? ['Crop'] : []),
  ...(settings.resizeEnabled ? ['Resize'] : []),
];

export const PipelinePresetModal = (
  props: Omit<PipelinePresetDialogProps<Settings>, 'getSteps'>
) => <PipelinePresetDialog {...props} getSteps={getSteps} />;
