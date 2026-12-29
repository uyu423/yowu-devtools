import { downloadFile } from '@/lib/download';
import { isRecord } from '@/lib/safeStorage';
import type { StoredFormat } from '@/lib/storedValue';
import { useStoredValue } from './useStoredValue';

export interface PresetImportResult {
  success: boolean;
  /** Presets that the message to the user names */
  count: number;
  /** Key of a text */
  error?: string;
}

/** What differs between the presets of the tools. `Content` is all but the id. */
export interface PresetKind<Content extends object> {
  key: string;
  /** Start of the name of an exported file; the date follows */
  fileName: string;
  /** Reads an entry of the storage or a file; null if the tool cannot use it */
  read: (entry: Record<string, unknown>) => Content | null;
  /**
   * What an import does with the present presets:
   * - `replace`: removes them, even if the file has no usable preset
   * - `add`: keeps them and does not add again what `isSame` finds among them.
   *   A file without a usable preset is refused.
   */
  onImport:
    | { mode: 'replace' }
    | {
        mode: 'add';
        isSame: (a: Content, b: Content) => boolean;
        /** Whether the count includes presets that were there already */
        countsKnown: boolean;
      };
}

const createId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

/** The entries of a file or the storage; null for another format or version */
const getEntries = (data: unknown): unknown[] | null =>
  isRecord(data) && data.version === 1 && Array.isArray(data.presets)
    ? data.presets
    : null;

/** The same in the storage and in an exported file */
const toStore = (presets: unknown[]) => ({ version: 1, presets });

/**
 * Creates the hook for the presets that a user saves in a tool, exports to a
 * file and imports again. Call it outside of components.
 *
 * Common to all tools: the format `{ version: 1, presets }`, unusable entries
 * are left out, and an import gives new ids, because a file may repeat those of
 * present presets. If an import fails, nothing changes.
 */
export function createPresetStore<Content extends object>({
  key,
  fileName,
  read,
  onImport,
}: PresetKind<Content>) {
  type Preset = Content & { id: string };

  const readPresets = (entries: unknown[]): Preset[] =>
    entries.flatMap((entry, index) => {
      const content = isRecord(entry) ? read(entry) : null;
      if (!isRecord(entry) || !content) return [];
      // The same each time it is read, or the preset could not be deleted
      const id = typeof entry.id === 'string' ? entry.id : `stored-${index}`;
      return [{ ...content, id }];
    });

  const format: StoredFormat<Preset[]> = {
    key,
    empty: [],
    parse: (data) => {
      const entries = getEntries(data);
      return entries && readPresets(entries);
    },
    toJson: toStore,
  };

  return function usePresetStore() {
    const [presets, changePresets] = useStoredValue(format);

    const addPreset = (content: Content) =>
      changePresets((current) => [...current, { ...content, id: createId() }]);

    const removePreset = (id: string) =>
      changePresets((current) => current.filter((preset) => preset.id !== id));

    const clearAllPresets = () => changePresets(() => []);

    const exportPresets = () =>
      downloadFile(
        JSON.stringify(toStore(presets), null, 2),
        `${fileName}-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json'
      );

    const importPresets = async (file: File): Promise<PresetImportResult> => {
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
      const entries = getEntries(data);
      if (!entries) return fail('common.preset.invalidFormat');
      const imported = readPresets(entries).map((preset) => ({
        ...preset,
        id: createId(),
      }));

      if (onImport.mode === 'replace') {
        changePresets(() => imported);
        return { success: true, count: imported.length };
      }
      if (imported.length === 0) return fail('common.preset.invalidFormat');
      let added = 0;
      changePresets((current) => {
        const missing = imported.filter(
          (preset) => !current.some((other) => onImport.isSame(other, preset))
        );
        added = missing.length;
        return [...current, ...missing];
      });
      return {
        success: true,
        count: onImport.countsKnown ? imported.length : added,
      };
    };

    return {
      presets,
      addPreset,
      removePreset,
      clearAllPresets,
      exportPresets,
      importPresets,
    };
  };
}
