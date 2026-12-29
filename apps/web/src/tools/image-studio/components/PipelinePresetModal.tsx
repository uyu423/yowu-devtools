import {
  PipelinePresetDialog,
  type PipelinePresetDialogProps,
} from '@/components/common/PipelinePresetDialog';
import type { ImagePipelinePreset } from '../hooks/usePipelinePresets';

type Settings = ImagePipelinePreset['settings'];

const getSteps = (settings: Settings) => [
  ...(settings.cropEnabled ? ['Crop'] : []),
  ...(settings.resizeEnabled ? ['Resize'] : []),
  ...(settings.rotateEnabled ? ['Rotate'] : []),
];

export const PipelinePresetModal = (
  props: Omit<PipelinePresetDialogProps<Settings>, 'getSteps'>
) => <PipelinePresetDialog {...props} getSteps={getSteps} />;
