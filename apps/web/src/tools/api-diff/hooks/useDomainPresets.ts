/**
 * useDomainPresets - Domain Preset 관리 훅
 */

import { useCallback } from 'react';
import type { DomainPreset, DomainPresetsStore } from '../types';
import { generateId } from '../constants';
import { useStoredValue } from '@/hooks/useStoredValue';
import { isRecord } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import type { StoredFormat } from '@/lib/storedValue';

const isPreset = (preset: unknown): preset is DomainPreset =>
  isRecord(preset) &&
  typeof preset.id === 'string' &&
  typeof preset.title === 'string' &&
  typeof preset.domain === 'string';

const PRESETS: StoredFormat<DomainPreset[]> = {
  key: STORAGE_KEYS.apiDiff.domainPresets,
  empty: [],
  parse: (data) =>
    isRecord(data) && data.version === 1 && Array.isArray(data.presets)
      ? data.presets.filter(isPreset)
      : null,
  toJson: (presets): DomainPresetsStore => ({ version: 1, presets }),
};

export function useDomainPresets() {
  const [presets, changePresets] = useStoredValue(PRESETS);

  // Add a new preset
  const addPreset = useCallback((title: string, domain: string) => {
    const newPreset: DomainPreset = {
      id: generateId(),
      title: title.trim(),
      domain: domain.trim(),
    };
    changePresets((prev) => [...prev, newPreset]);
    return newPreset;
  }, [changePresets]);

  // Update a preset
  const updatePreset = useCallback((id: string, updates: Partial<Omit<DomainPreset, 'id'>>) => {
    changePresets((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              ...(updates.title !== undefined && { title: updates.title.trim() }),
              ...(updates.domain !== undefined && { domain: updates.domain.trim() }),
            }
          : p
      )
    );
  }, [changePresets]);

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
    const data: DomainPresetsStore = { version: 1, presets };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `domain-presets-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [presets]);

  // Import presets from JSON (overwrites existing)
  const importPresets = useCallback((file: File): Promise<{ success: boolean; count: number; error?: string }> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const parsed = JSON.parse(content);
          if (parsed.version === 1 && Array.isArray(parsed.presets)) {
            // Validate and regenerate IDs to avoid conflicts
            const validPresets: DomainPreset[] = parsed.presets
              .filter((p: unknown) => {
                if (typeof p !== 'object' || p === null) return false;
                const preset = p as Record<string, unknown>;
                return typeof preset.title === 'string' && typeof preset.domain === 'string';
              })
              .map((p: Record<string, unknown>) => ({
                id: generateId(),
                title: String(p.title).trim(),
                domain: String(p.domain).trim(),
              }));
            changePresets(() => validPresets);
            resolve({ success: true, count: validPresets.length });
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
  }, [changePresets]);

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

export default useDomainPresets;
