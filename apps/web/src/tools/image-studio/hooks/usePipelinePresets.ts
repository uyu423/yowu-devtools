import {
  createPipelinePreset,
  readPipelinePreset,
  type PipelinePreset,
  type PipelinePresetContent,
} from '@/components/studio/pipelinePreset';
import { createPresetStore } from '@/hooks/createPresetStore';
import { isRecord } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import {
  ASPECT_RATIOS,
  EXPORT_FORMATS,
  RESIZE_MODES,
  RESIZE_QUALITIES,
  ROTATIONS,
} from '../constants';
import { DEFAULT_STATE, PIPELINE_KEYS, type PipelineSettings } from '../state';

export type ImagePipelinePreset = PipelinePreset<PipelineSettings>;

const OPTIONS: Partial<Record<keyof PipelineSettings, unknown[]>> = {
  cropAspectRatio: ASPECT_RATIOS,
  resizeMode: RESIZE_MODES,
  resizeQuality: RESIZE_QUALITIES,
  rotation: ROTATIONS,
  exportFormat: EXPORT_FORMATS,
};

/** Uses the default for every setting that is missing or not usable. */
function readSettings(settings: unknown): PipelineSettings | null {
  if (!isRecord(settings)) return null;
  const complete = { ...settings };
  for (const key of PIPELINE_KEYS) {
    const value = settings[key];
    const fallback = DEFAULT_STATE[key];
    const isUsable = OPTIONS[key]
      ? OPTIONS[key].includes(value)
      : typeof value === typeof fallback && value !== null;
    if (!isUsable) complete[key] = fallback;
  }
  return complete as unknown as PipelineSettings;
}

const toComparable = ({
  name,
  description,
  createdAt,
  settings,
}: PipelinePresetContent<PipelineSettings>) =>
  JSON.stringify([name, description, createdAt, settings]);

const usePresetStore = createPresetStore<PipelinePresetContent<PipelineSettings>>({
  key: STORAGE_KEYS.imageStudio.pipelinePresets,
  fileName: 'image-studio-presets',
  read: (entry) => readPipelinePreset(entry, readSettings),
  onImport: {
    mode: 'add',
    isSame: (a, b) => toComparable(a) === toComparable(b),
    countsKnown: true,
  },
});

export function usePipelinePresets() {
  const store = usePresetStore();
  return {
    ...store,
    addPreset: (name: string, description: string, settings: PipelineSettings) =>
      store.addPreset(createPipelinePreset(name, description, settings)),
  };
}
