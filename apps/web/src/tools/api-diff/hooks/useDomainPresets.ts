import { createPresetStore } from '@/hooks/createPresetStore';
import { STORAGE_KEYS } from '@/lib/storageKeys';

const createPreset = (title: string, domain: string) => ({
  title: title.trim(),
  domain: domain.trim(),
});

const usePresetStore = createPresetStore({
  key: STORAGE_KEYS.apiDiff.domainPresets,
  fileName: 'domain-presets',
  read: ({ title, domain }) =>
    typeof title === 'string' && typeof domain === 'string'
      ? createPreset(title, domain)
      : null,
  // The studios add the presets of a file instead
  onImport: { mode: 'replace' },
});

export function useDomainPresets() {
  const store = usePresetStore();
  return {
    ...store,
    addPreset: (title: string, domain: string) =>
      store.addPreset(createPreset(title, domain)),
  };
}
