import {
  createPipelinePreset,
  pickSettings,
  readPipelinePreset,
  type PipelinePreset,
  type PipelinePresetContent,
} from '@/components/studio/pipelinePreset';
import { createPresetStore } from '@/hooks/createPresetStore';
import { isRecord } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import {
  DEFAULT_STATE,
  EXPORT_FORMAT_OPTIONS,
  PIPELINE_KEYS,
  QUALITY_PRESET_OPTIONS,
  RESIZE_MODE_OPTIONS,
  type PipelineSettings,
} from '../constants';

export type VideoPipelinePreset = PipelinePreset<PipelineSettings>;

const DEFAULT_SETTINGS = pickSettings(DEFAULT_STATE, PIPELINE_KEYS);

const OPTIONS: Partial<Record<keyof PipelineSettings, { value: unknown }[]>> = {
  resizeMode: RESIZE_MODE_OPTIONS,
  exportFormat: EXPORT_FORMAT_OPTIONS,
  qualityPreset: QUALITY_PRESET_OPTIONS,
};

/** Uses the default for missing settings. Null if one of them is not usable. */
function readSettings(value: unknown): PipelineSettings | null {
  if (!isRecord(value)) return null;
  const settings = { ...DEFAULT_SETTINGS, ...value };
  const isUsable = PIPELINE_KEYS.every((key) => {
    const setting: unknown = settings[key];
    if (OPTIONS[key]) return OPTIONS[key].some((option) => option.value === setting);
    if (typeof setting === 'number' && setting <= 0) return false;
    return typeof setting === typeof DEFAULT_SETTINGS[key];
  });
  return isUsable ? settings : null;
}

const usePresetStore = createPresetStore<PipelinePresetContent<PipelineSettings>>({
  key: STORAGE_KEYS.videoStudio.pipelinePresets,
  fileName: 'video-studio-presets',
  read: (entry) => readPipelinePreset(entry, readSettings),
  onImport: {
    mode: 'add',
    isSame: (a, b) =>
      a.name === b.name &&
      a.description === b.description &&
      PIPELINE_KEYS.every((key) => a.settings[key] === b.settings[key]),
    countsKnown: false,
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
