/**
 * usePipelinePresets - Pipeline Preset 관리 훅 (Image Studio)
 */

import { useCallback } from 'react';
import { useStoredValue } from '@/hooks/useStoredValue';
import { isRecord } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import type { StoredFormat } from '@/lib/storedValue';
import {
  ASPECT_RATIO_OPTIONS,
  DEFAULT_STATE,
  EXPORT_FORMAT_OPTIONS,
  QUALITY_OPTIONS,
  RESIZE_MODE_OPTIONS,
  ROTATION_OPTIONS,
} from '../constants';

import type {
  AspectRatio,
  CustomAspectRatio,
  ResizeMode,
  InterpolationQuality,
  Rotation,
  ExportFormat,
} from '../types';

export interface ImagePipelinePreset {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  settings: {
    // Crop settings
    cropEnabled: boolean;
    cropAspectRatio: AspectRatio;
    cropCustomRatio: CustomAspectRatio;
    // Resize settings
    resizeEnabled: boolean;
    resizeWidth: number;
    resizeHeight: number;
    resizeLockAspect: boolean;
    resizeMode: ResizeMode;
    resizeQuality: InterpolationQuality;
    // Rotate settings
    rotateEnabled: boolean;
    rotation: Rotation;
    flipHorizontal: boolean;
    flipVertical: boolean;
    // Export settings
    exportFormat: ExportFormat;
    exportQuality: number;
    exportSuffix: string;
  };
}

interface PipelinePresetsStore {
  version: number;
  presets: ImagePipelinePreset[];
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

const OPTIONS: Partial<Record<keyof typeof DEFAULT_STATE, { value: unknown }[]>> = {
  cropAspectRatio: ASPECT_RATIO_OPTIONS,
  resizeMode: RESIZE_MODE_OPTIONS,
  resizeQuality: QUALITY_OPTIONS,
  rotation: ROTATION_OPTIONS,
  exportFormat: EXPORT_FORMAT_OPTIONS,
};

/** Fills in the default for every setting that is missing or not usable. */
function completeSettings(settings: Record<string, unknown>): ImagePipelinePreset['settings'] {
  const complete = { ...settings };
  for (const [key, fallback] of Object.entries(DEFAULT_STATE)) {
    if (key === 'cropArea') continue; // belongs to an image, not to a preset
    const value = settings[key];
    const options = OPTIONS[key as keyof typeof OPTIONS];
    const isUsable = options
      ? options.some((option) => option.value === value)
      : typeof value === typeof fallback && value !== null;
    if (!isUsable) complete[key] = fallback;
  }
  return complete as ImagePipelinePreset['settings'];
}

/** Reads presets from a file or from storage, leaving out entries that are not presets. */
function readPresets(entries: unknown[]): ImagePipelinePreset[] {
  return entries.flatMap((entry, index) => {
    if (!isRecord(entry) || typeof entry.name !== 'string' || !isRecord(entry.settings)) return [];
    return {
      // The same each time it is read, or it could not be deleted
      id: typeof entry.id === 'string' ? entry.id : `stored-${index}`,
      name: entry.name.trim(),
      description: entry.description ? String(entry.description).trim() : undefined,
      createdAt: typeof entry.createdAt === 'number' ? entry.createdAt : Date.now(),
      settings: completeSettings(entry.settings),
    };
  });
}

/** Whether two presets are the same apart from their id */
const isSamePreset = (a: ImagePipelinePreset, b: ImagePipelinePreset) =>
  JSON.stringify({ ...a, id: '' }) === JSON.stringify({ ...b, id: '' });

const PRESETS: StoredFormat<ImagePipelinePreset[]> = {
  key: STORAGE_KEYS.imageStudio.pipelinePresets,
  empty: [],
  parse: (data) =>
    isRecord(data) && data.version === 1 && Array.isArray(data.presets)
      ? readPresets(data.presets)
      : null,
  toJson: (presets): PipelinePresetsStore => ({ version: 1, presets }),
};

export function usePipelinePresets() {
  const [presets, changePresets] = useStoredValue(PRESETS);

  // Add a new preset
  const addPreset = useCallback(
    (name: string, description: string, settings: ImagePipelinePreset['settings']) => {
      const newPreset: ImagePipelinePreset = {
        id: generateId(),
        name: name.trim(),
        description: description.trim() || undefined,
        createdAt: Date.now(),
        settings,
      };
      changePresets((prev) => [...prev, newPreset]);
      return newPreset;
    },
    [changePresets]
  );

  // Update a preset
  const updatePreset = useCallback(
    (id: string, updates: Partial<Omit<ImagePipelinePreset, 'id' | 'createdAt'>>) => {
      changePresets((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                ...(updates.name !== undefined && { name: updates.name.trim() }),
                ...(updates.description !== undefined && {
                  description: updates.description.trim() || undefined,
                }),
                ...(updates.settings !== undefined && { settings: updates.settings }),
              }
            : p
        )
      );
    },
    [changePresets]
  );

  // Remove a preset
  const removePreset = useCallback((id: string) => {
    changePresets((prev) => prev.filter((p) => p.id !== id));
  }, [changePresets]);

  // Clear all presets
  const clearAllPresets = useCallback(() => {
    changePresets(() => []);
  }, [changePresets]);

  // Export presets as JSON
  const exportPresets = useCallback(() => {
    const data: PipelinePresetsStore = { version: 1, presets };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `image-studio-presets-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [presets]);

  // Import presets from JSON, keeping the existing ones. error is the i18n key of the reason.
  const importPresets = useCallback(
    (file: File): Promise<{ success: boolean; count: number; error?: string }> => {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const content = e.target?.result as string;
            const parsed = JSON.parse(content);
            if (parsed.version === 1 && Array.isArray(parsed.presets)) {
              // New ids, because the file may repeat the ids of existing presets
              const imported = readPresets(parsed.presets).map((preset) => ({
                ...preset,
                id: generateId(),
              }));
              if (imported.length === 0) {
                resolve({ success: false, count: 0, error: 'common.preset.invalidFormat' });
                return;
              }
              // Added to the existing presets; importing the same file twice changes nothing
              changePresets((prev) => [
                ...prev,
                ...imported.filter((preset) => !prev.some((other) => isSamePreset(other, preset))),
              ]);
              resolve({ success: true, count: imported.length });
            } else {
              resolve({ success: false, count: 0, error: 'common.preset.invalidFormat' });
            }
          } catch {
            resolve({ success: false, count: 0, error: 'common.preset.invalidJson' });
          }
        };
        reader.onerror = () => {
          resolve({ success: false, count: 0, error: 'common.fileReadFailed' });
        };
        reader.readAsText(file);
      });
    },
    [changePresets]
  );

  return {
    presets,
    addPreset,
    updatePreset,
    removePreset,
    clearAllPresets,
    exportPresets,
    importPresets,
  };
}

export default usePipelinePresets;
