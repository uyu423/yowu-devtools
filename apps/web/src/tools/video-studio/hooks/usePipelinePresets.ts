/**
 * usePipelinePresets - Pipeline Preset 관리 훅 (Video Studio)
 */

import { useState, useCallback, useEffect } from 'react';
import { STORAGE_KEYS } from '@/lib/storageKeys';

const STORAGE_KEY = STORAGE_KEYS.videoStudio.pipelinePresets;

import {
  DEFAULT_STATE,
  EXPORT_FORMAT_OPTIONS,
  QUALITY_PRESET_OPTIONS,
  RESIZE_MODE_OPTIONS,
} from '../constants';
import type { ResizeMode, ExportFormat, QualityPreset } from '../types';

export interface VideoPipelinePreset {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  settings: {
    // Pipeline step activation (thumbnail is separate - outputs image)
    trimEnabled: boolean;
    cutEnabled: boolean;
    cropEnabled: boolean;
    resizeEnabled: boolean;
    // Resize settings
    resizeWidth: number;
    resizeHeight: number;
    resizeLockAspect: boolean;
    resizeMode: ResizeMode;
    // Export settings
    exportFormat: ExportFormat;
    qualityPreset: QualityPreset;
    exportSuffix: string;
  };
}

interface PipelinePresetsStore {
  version: number;
  presets: VideoPipelinePreset[];
}

const DEFAULT_STORE: PipelinePresetsStore = {
  version: 1,
  presets: [],
};

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

const DEFAULT_SETTINGS: VideoPipelinePreset['settings'] = {
  trimEnabled: DEFAULT_STATE.trimEnabled,
  cutEnabled: DEFAULT_STATE.cutEnabled,
  cropEnabled: DEFAULT_STATE.cropEnabled,
  resizeEnabled: DEFAULT_STATE.resizeEnabled,
  resizeWidth: DEFAULT_STATE.resizeWidth,
  resizeHeight: DEFAULT_STATE.resizeHeight,
  resizeLockAspect: DEFAULT_STATE.resizeLockAspect,
  resizeMode: DEFAULT_STATE.resizeMode,
  exportFormat: DEFAULT_STATE.exportFormat,
  qualityPreset: DEFAULT_STATE.qualityPreset,
  exportSuffix: DEFAULT_STATE.exportSuffix,
};

const ALLOWED_VALUES: Record<string, string[]> = {
  resizeMode: RESIZE_MODE_OPTIONS.map((o) => o.value),
  exportFormat: EXPORT_FORMAT_OPTIONS.map((o) => o.value),
  qualityPreset: QUALITY_PRESET_OPTIONS.map((o) => o.value),
};

/** Fills in missing settings; null when the value cannot be used as settings. */
function readSettings(value: unknown): VideoPipelinePreset['settings'] | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const settings: Record<string, unknown> = { ...DEFAULT_SETTINGS, ...value };
  const isValid = Object.entries(DEFAULT_SETTINGS).every(([key, fallback]) => {
    const setting = settings[key];
    if (typeof setting !== typeof fallback) return false;
    if (typeof setting === 'number') return setting > 0;
    return !(key in ALLOWED_VALUES) || ALLOWED_VALUES[key].includes(setting as string);
  });
  return isValid ? (settings as VideoPipelinePreset['settings']) : null;
}

/** Keeps the presets that have a name and usable settings. */
function readPresets(values: unknown[]): VideoPipelinePreset[] {
  return values.flatMap((value) => {
    const preset = value as VideoPipelinePreset | null | undefined;
    const settings = readSettings(preset?.settings);
    return preset && settings && typeof preset.name === 'string' ? [{ ...preset, settings }] : [];
  });
}

function isSamePreset(a: VideoPipelinePreset, b: VideoPipelinePreset): boolean {
  return (
    a.name === b.name &&
    a.description === b.description &&
    Object.keys(DEFAULT_SETTINGS).every((key) => {
      const setting = key as keyof VideoPipelinePreset['settings'];
      return a.settings[setting] === b.settings[setting];
    })
  );
}

function loadPresets(): PipelinePresetsStore {
  if (typeof window === 'undefined') return DEFAULT_STORE;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_STORE;
    const parsed = JSON.parse(stored);
    if (parsed.version === 1 && Array.isArray(parsed.presets)) {
      return { version: 1, presets: readPresets(parsed.presets) };
    }
    return DEFAULT_STORE;
  } catch {
    return DEFAULT_STORE;
  }
}

function savePresets(store: PipelinePresetsStore): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors
  }
}

export function usePipelinePresets() {
  const [presets, setPresets] = useState<VideoPipelinePreset[]>(() => loadPresets().presets);

  // Sync to localStorage when presets change
  useEffect(() => {
    savePresets({ version: 1, presets });
  }, [presets]);

  // Add a new preset
  const addPreset = useCallback(
    (name: string, description: string, settings: VideoPipelinePreset['settings']) => {
      const newPreset: VideoPipelinePreset = {
        id: generateId(),
        name: name.trim(),
        description: description.trim() || undefined,
        createdAt: Date.now(),
        settings,
      };
      setPresets((prev) => [...prev, newPreset]);
      return newPreset;
    },
    []
  );

  // Update a preset
  const updatePreset = useCallback(
    (id: string, updates: Partial<Omit<VideoPipelinePreset, 'id' | 'createdAt'>>) => {
      setPresets((prev) =>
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
    []
  );

  // Remove a preset
  const removePreset = useCallback((id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // Clear all presets
  const clearAllPresets = useCallback(() => {
    setPresets([]);
  }, []);

  // Export presets as JSON
  const exportPresets = useCallback(() => {
    const data: PipelinePresetsStore = { version: 1, presets };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `video-studio-presets-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [presets]);

  // Import presets from JSON. error is the i18n key of the reason.
  const importPresets = useCallback(
    (file: File): Promise<{ success: boolean; count: number; error?: string }> => {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const content = e.target?.result as string;
            const parsed = JSON.parse(content);
            if (parsed.version === 1 && Array.isArray(parsed.presets)) {
              // Regenerate IDs to avoid conflicts
              const imported = readPresets(parsed.presets).map((p) => ({
                id: generateId(),
                name: p.name.trim(),
                description: p.description ? String(p.description).trim() : undefined,
                createdAt: typeof p.createdAt === 'number' ? p.createdAt : Date.now(),
                settings: p.settings,
              }));
              if (imported.length === 0) {
                resolve({ success: false, count: 0, error: 'common.preset.invalidFormat' });
                return;
              }
              // Add to the current presets instead of replacing them
              const added = imported.filter((p) => !presets.some((q) => isSamePreset(p, q)));
              setPresets((prev) => [...prev, ...added]);
              resolve({ success: true, count: added.length });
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
    [presets]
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
