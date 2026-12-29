import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { usePipelinePresets, type VideoPipelinePreset } from './usePipelinePresets';

const KEY = STORAGE_KEYS.videoStudio.pipelinePresets;

const settings: VideoPipelinePreset['settings'] = {
  trimEnabled: true,
  cutEnabled: false,
  cropEnabled: false,
  resizeEnabled: true,
  resizeWidth: 1280,
  resizeHeight: 720,
  resizeLockAspect: true,
  resizeMode: 'contain',
  exportFormat: 'webm',
  qualityPreset: 'high',
  exportSuffix: '_hd',
};

const stored = () => JSON.parse(localStorage.getItem(KEY)!);
const jsonFile = (content: string) =>
  new File([content], 'presets.json', { type: 'application/json' });

function setup(presets: Partial<VideoPipelinePreset>[] = []) {
  if (presets.length > 0) {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, presets }));
  }
  return renderHook(() => usePipelinePresets()).result;
}

const first = { id: 'a', name: 'First', createdAt: 1, settings };
const second = { id: 'b', name: 'Second', description: 'Old', createdAt: 2, settings };

describe('stored presets', () => {
  it('loads presets saved earlier', () => {
    expect(setup([first, second]).current.presets).toEqual([first, second]);
  });

  it.each([
    ['broken JSON', '{oops'],
    ['an unknown version', JSON.stringify({ version: 2, presets: [first] })],
    ['a store without a preset list', JSON.stringify({ version: 1, presets: {} })],
  ])('starts empty with %s', (_, raw) => {
    localStorage.setItem(KEY, raw);
    expect(setup().current.presets).toEqual([]);
  });

  it('drops stored presets whose settings are broken and keeps the others', () => {
    const broken = { id: 'x', name: 'Broken', createdAt: 3, settings: null };
    const hook = setup([broken as never, first]);
    expect(hook.current.presets).toEqual([first]);
    // Opening the tool changes nothing, only the user does
    expect(stored().presets).toEqual([broken, first]);
    act(() => hook.current.updatePreset('a', { name: 'Renamed' }));
    expect(stored().presets).toEqual([{ ...first, name: 'Renamed' }]);
  });

  it('can delete a stored preset without an id', () => {
    const { name, createdAt } = first;
    const hook = setup([{ name, createdAt, settings }, second]);
    act(() => hook.current.removePreset(hook.current.presets[0].id));
    expect(hook.current.presets).toEqual([second]);
  });

  it('completes stored presets that lack newer settings', () => {
    const old: Partial<typeof settings> = { ...settings };
    delete old.exportSuffix;
    const hook = setup([{ ...first, settings: old as typeof settings }]);
    expect(hook.current.presets).toEqual([{ ...first, settings: { ...settings, exportSuffix: '' } }]);
  });

  it('keeps presets in memory when the browser refuses to store them', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const hook = setup();
    act(() => void hook.current.addPreset('Unsaved', '', settings));
    expect(hook.current.presets.map((p) => p.name)).toEqual(['Unsaved']);
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});

describe('editing presets', () => {
  it('adds a preset with trimmed texts and persists it', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    const hook = setup([first]);
    act(() => void hook.current.addPreset('  Social  ', '  For reels ', settings));

    const added = hook.current.presets[1];
    expect(added).toMatchObject({
      name: 'Social',
      description: 'For reels',
      createdAt: 1_700_000_000_000,
      settings,
    });
    expect(stored()).toEqual({ version: 1, presets: [first, added] });
  });

  it('gives presets distinct ids and drops blank descriptions', () => {
    const hook = setup();
    act(() => {
      hook.current.addPreset('One', '   ', settings);
      hook.current.addPreset('Two', '', settings);
    });
    const [one, two] = hook.current.presets;
    expect(one.description).toBeUndefined();
    expect(one.id).not.toBe(two.id);
  });

  it('updates only the given fields of the matching preset', () => {
    const hook = setup([first, second]);
    act(() => hook.current.updatePreset('b', { name: ' Renamed ' }));
    expect(hook.current.presets).toEqual([first, { ...second, name: 'Renamed' }]);

    const changed = { ...settings, exportFormat: 'mp4' as const };
    act(() => hook.current.updatePreset('b', { description: ' ', settings: changed }));
    expect(stored().presets).toEqual([
      first,
      { id: 'b', name: 'Renamed', createdAt: 2, settings: changed },
    ]);
  });

  it('removes one preset, or all of them', () => {
    const hook = setup([first, second]);
    act(() => hook.current.removePreset('a'));
    expect(stored().presets).toEqual([second]);
    act(() => hook.current.clearAllPresets());
    expect(hook.current.presets).toEqual([]);
    expect(stored().presets).toEqual([]);
  });
});

describe('export', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:presets');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    Reflect.deleteProperty(URL, 'createObjectURL');
    Reflect.deleteProperty(URL, 'revokeObjectURL');
  });

  it('downloads a dated JSON file that can be imported again', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-04T10:00:00Z') });
    const clicked: { href: string; download: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicked.push({ href: this.href, download: this.download });
    });
    const hook = setup([second]);
    act(() => hook.current.exportPresets());

    expect(clicked).toEqual([
      { href: 'blob:presets', download: 'video-studio-presets-2026-03-04.json' },
    ]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:presets');
    expect(document.querySelector('a')).toBeNull();

    const blob = vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob;
    act(() => hook.current.clearAllPresets());
    await act(async () => {
      await hook.current.importPresets(new File([blob], 'presets.json'));
    });
    expect(hook.current.presets).toEqual([{ ...second, id: expect.any(String) }]);
  });
});

describe('import', () => {
  it('keeps valid presets, cleans their texts and assigns new ids', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(5000);
    const hook = setup();
    let result;
    await act(async () => {
      result = await hook.current.importPresets(
        jsonFile(
          JSON.stringify({
            version: 1,
            presets: [
              { ...second, name: ' Second ', description: ' Old ' },
              { name: 'No date', settings },
              { name: 42, settings },
              { name: 'No settings' },
              null,
              'text',
            ],
          })
        )
      );
    });

    expect(result).toEqual({ success: true, count: 2 });
    expect(hook.current.presets).toEqual([
      { id: expect.any(String), name: 'Second', description: 'Old', createdAt: 2, settings },
      { id: expect.any(String), name: 'No date', createdAt: 5000, settings },
    ]);
    const ids = hook.current.presets.map((p) => p.id);
    expect(ids).not.toContain('b');
    expect(new Set(ids).size).toBe(2);
  });

  const importing = async (hook: ReturnType<typeof setup>, presets: unknown[]) => {
    let result;
    await act(async () => {
      result = await hook.current.importPresets(jsonFile(JSON.stringify({ version: 1, presets })));
    });
    return result;
  };

  it.each([
    ['null', null],
    ['a list', []],
    ['a non-positive size', { ...settings, resizeWidth: 0 }],
    ['a wrong type', { ...settings, exportFormat: 5 }],
    ['an unknown format', { ...settings, exportFormat: 'png' }],
    ['an unknown mode', { ...settings, resizeMode: 'fill' }],
    ['an unknown quality', { ...settings, qualityPreset: 'best' }],
  ])('rejects a preset whose settings are or have %s', async (_, broken) => {
    const hook = setup([first]);
    await expect(importing(hook, [{ name: 'Broken', settings: broken }])).resolves.toEqual({
      success: false,
      count: 0,
      error: 'common.preset.invalidFormat',
    });
    expect(stored().presets).toEqual([first]);
  });

  it('adds to the current presets, without repeating those already there', async () => {
    const hook = setup([first]);
    const file = [{ ...first, id: 'other' }, second];
    await expect(importing(hook, file)).resolves.toEqual({ success: true, count: 1 });
    expect(hook.current.presets.map((p) => p.name)).toEqual(['First', 'Second']);
    expect(hook.current.presets[0]).toEqual(first);
    // Same name with other settings is a different preset
    const changed = { ...first, settings: { ...settings, resizeWidth: 640 } };
    await expect(importing(hook, [changed])).resolves.toEqual({ success: true, count: 1 });
    expect(stored().presets).toHaveLength(3);
  });

  it.each([
    ['a file of another version', '{"version":2,"presets":[]}', 'common.preset.invalidFormat'],
    ['a file without presets', '{"version":1}', 'common.preset.invalidFormat'],
    ['text that is not JSON', 'hello', 'common.preset.invalidJson'],
  ])('rejects %s and keeps the current presets', async (_, content, error) => {
    const hook = setup([first]);
    await expect(hook.current.importPresets(jsonFile(content))).resolves.toEqual({
      success: false,
      count: 0,
      error,
    });
    expect(hook.current.presets).toEqual([first]);
  });

  it('reports a file that cannot be read', async () => {
    vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function (
      this: FileReader
    ) {
      this.dispatchEvent(new ProgressEvent('error'));
    });
    await expect(setup().current.importPresets(jsonFile('{}'))).resolves.toEqual({
      success: false,
      count: 0,
      error: 'common.fileReadFailed',
    });
  });
});
