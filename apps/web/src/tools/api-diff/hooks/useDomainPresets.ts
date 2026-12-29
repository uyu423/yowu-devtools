import { useStoredValue } from '@/hooks/useStoredValue';
import { downloadFile } from '@/lib/download';
import { isRecord } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import type { StoredFormat } from '@/lib/storedValue';
import type { DomainPreset } from '../types';

const isPreset = (preset: unknown): preset is DomainPreset =>
  isRecord(preset) &&
  typeof preset.id === 'string' &&
  typeof preset.title === 'string' &&
  typeof preset.domain === 'string';

/** Also the content of an exported file */
const toStore = (presets: DomainPreset[]) => ({ version: 1, presets });

const PRESETS: StoredFormat<DomainPreset[]> = {
  key: STORAGE_KEYS.apiDiff.domainPresets,
  empty: [],
  parse: (data) =>
    isRecord(data) && data.version === 1 && Array.isArray(data.presets)
      ? data.presets.filter(isPreset)
      : null,
  toJson: toStore,
};

const createPreset = (title: string, domain: string): DomainPreset => ({
  id: crypto.randomUUID(),
  title: title.trim(),
  domain: domain.trim(),
});

export function useDomainPresets() {
  const [presets, changePresets] = useStoredValue(PRESETS);

  const addPreset = (title: string, domain: string) => {
    const preset = createPreset(title, domain);
    changePresets((previous) => [...previous, preset]);
    return preset;
  };

  const removePreset = (id: string) =>
    changePresets((previous) => previous.filter((preset) => preset.id !== id));

  const clearAllPresets = () => changePresets(() => []);

  const exportPresets = () =>
    downloadFile(
      JSON.stringify(toStore(presets), null, 2),
      `domain-presets-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );

  /** Replaces the presets by those of a file. `error` is a key of the texts. */
  const importPresets = async (
    file: File
  ): Promise<{ success: boolean; count: number; error?: string }> => {
    const fail = (error: string) => ({ success: false, count: 0, error });
    let text: string;
    try {
      text = await file.text();
    } catch {
      return fail('common.fileReadFailed');
    }
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return fail('common.preset.invalidJson');
    }
    if (!isRecord(data) || data.version !== 1 || !Array.isArray(data.presets)) {
      return fail('common.preset.invalidFormat');
    }
    // New IDs, because those in the file may be repeated
    const imported = data.presets.flatMap((preset: unknown) =>
      isRecord(preset) &&
      typeof preset.title === 'string' &&
      typeof preset.domain === 'string'
        ? [createPreset(preset.title, preset.domain)]
        : []
    );
    changePresets(() => imported);
    return { success: true, count: imported.length };
  };

  return {
    presets,
    addPreset,
    removePreset,
    clearAllPresets,
    exportPresets,
    importPresets,
  };
}
