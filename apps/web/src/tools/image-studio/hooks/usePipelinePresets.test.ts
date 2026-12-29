import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_STATE } from '../constants';
import { usePipelinePresets, type ImagePipelinePreset } from './usePipelinePresets';

const KEY = 'yowu-devtools:image-studio:pipeline-presets';
const settings: ImagePipelinePreset['settings'] = { ...DEFAULT_STATE, resizeWidth: 640 };
const stored = () => JSON.parse(localStorage.getItem(KEY)!);
const jsonFile = (content: unknown) =>
  new File([typeof content === 'string' ? content : JSON.stringify(content)], 'presets.json');

function setup() {
  return renderHook(() => usePipelinePresets()).result;
}

describe('editing', () => {
  it('stores a trimmed preset and brings it back after a reload', () => {
    const hook = setup();
    act(() => void hook.current.addPreset('  Blog 사진 ', '  ', settings));

    expect(hook.current.presets).toHaveLength(1);
    expect(hook.current.presets[0]).toMatchObject({ name: 'Blog 사진', settings });
    expect(hook.current.presets[0].description).toBeUndefined();
    expect(setup().current.presets[0]).toMatchObject({ name: 'Blog 사진' });
  });

  it('gives presets created at the same moment different ids', () => {
    const hook = setup();
    vi.spyOn(Date, 'now').mockReturnValue(1);
    act(() => {
      hook.current.addPreset('a', '', settings);
      hook.current.addPreset('b', '', settings);
    });
    const [a, b] = hook.current.presets;
    expect(a.id).not.toBe(b.id);
  });

  it('updates only the given fields of one preset', () => {
    const hook = setup();
    act(() => {
      hook.current.addPreset('a', 'first', settings);
      hook.current.addPreset('b', 'second', settings);
    });
    const [a, b] = hook.current.presets;

    act(() => hook.current.updatePreset(a.id, { name: ' renamed ' }));
    expect(hook.current.presets).toEqual([{ ...a, name: 'renamed' }, b]);

    const changed = { ...settings, exportFormat: 'webp' as const };
    act(() => hook.current.updatePreset(b.id, { description: ' ', settings: changed }));
    expect(hook.current.presets[1]).toMatchObject({ name: 'b', settings: changed });
    expect(hook.current.presets[1].description).toBeUndefined();
  });

  it('removes one preset, then all of them', () => {
    const hook = setup();
    act(() => {
      ['a', 'b', 'c'].forEach((name) => hook.current.addPreset(name, '', settings));
    });
    act(() => hook.current.removePreset(hook.current.presets[1].id));
    expect(hook.current.presets.map((p) => p.name)).toEqual(['a', 'c']);

    act(() => hook.current.clearAllPresets());
    expect(hook.current.presets).toEqual([]);
    expect(stored().presets).toEqual([]);
  });
});

describe('storage', () => {
  it.each([
    ['broken JSON', '{'],
    ['another version', '{"version":2,"presets":[{}]}'],
    ['a wrong shape', '{"version":1,"presets":{}}'],
  ])('starts empty when storage holds %s', (_label, raw) => {
    localStorage.setItem(KEY, raw);
    expect(setup().current.presets).toEqual([]);
  });

  it('drops stored presets that would break the window', () => {
    const good = { id: 'g', name: 'good', createdAt: 5, settings };
    localStorage.setItem(
      KEY,
      JSON.stringify({ version: 1, presets: [{ id: 'b', name: 'bad', settings: null }, good] })
    );
    expect(setup().current.presets).toEqual([good]);
  });

  it('can delete a stored preset without an id', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ version: 1, presets: [{ name: 'old', createdAt: 1, settings }] })
    );
    const hook = setup();
    act(() => hook.current.removePreset(hook.current.presets[0].id));
    expect(hook.current.presets).toEqual([]);
  });

  it('keeps working in memory when storage is full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const hook = setup();
    act(() => void hook.current.addPreset('a', '', settings));
    expect(hook.current.presets).toHaveLength(1);
  });
});

describe('files', () => {
  let exported: Blob;
  let fileName: string;

  beforeEach(() => {
    URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      exported = blob as Blob;
      return 'blob:presets';
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      fileName = this.download;
    });
  });

  it('exports a dated file that can be imported again', async () => {
    const hook = setup();
    act(() => void hook.current.addPreset('a', 'note', settings));
    const [original] = hook.current.presets;
    vi.useFakeTimers({ now: Date.UTC(2024, 1, 29, 12), toFake: ['Date'] });
    act(() => hook.current.exportPresets());
    vi.useRealTimers();
    expect(fileName).toBe('image-studio-presets-2024-02-29.json');
    expect(exported.type).toBe('application/json');

    act(() => hook.current.clearAllPresets());
    const file = new File([exported], fileName);
    await act(async () => {
      expect(await hook.current.importPresets(file)).toEqual({ success: true, count: 1 });
    });
    expect(hook.current.presets).toEqual([{ ...original, id: expect.any(String) }]);
  });

  it('imports usable entries only and fills in missing details', async () => {
    const hook = setup();
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const file = jsonFile({
      version: 1,
      presets: [
        { id: 'x', name: ' ok ', description: ' note ', createdAt: 5, settings },
        { id: 'x', name: 'no date', createdAt: 'yesterday', settings },
        { name: 7, settings },
        { name: 'no settings' },
        { name: 'null settings', settings: null },
        { name: 'list settings', settings: [] },
        null,
        'text',
      ],
    });
    await act(async () => {
      expect(await hook.current.importPresets(file)).toEqual({ success: true, count: 2 });
    });
    const [first, second] = hook.current.presets;
    expect(first).toMatchObject({ name: 'ok', description: 'note', createdAt: 5 });
    expect(second).toMatchObject({ name: 'no date', createdAt: 1234 });
    expect(first.id).not.toBe(second.id);
  });

  it('adds imported presets to the existing ones, without duplicates', async () => {
    const hook = setup();
    act(() => void hook.current.addPreset('mine', 'note', settings));
    const [mine] = hook.current.presets;
    const file = jsonFile({ version: 1, presets: [mine, { name: 'theirs', createdAt: 5, settings }] });
    await act(async () => {
      expect(await hook.current.importPresets(file)).toEqual({ success: true, count: 2 });
    });
    expect(hook.current.presets.map((p) => p.name)).toEqual(['mine', 'theirs']);
    expect(hook.current.presets[0]).toEqual(mine);
  });

  it('replaces missing and unknown settings with the defaults', async () => {
    const hook = setup();
    const partial = {
      resizeWidth: 300,
      resizeHeight: 'tall',
      cropCustomRatio: null,
      exportFormat: 'tiff',
      rotation: 45,
    };
    await act(async () => {
      await hook.current.importPresets(
        jsonFile({ version: 1, presets: [{ name: 'old', settings: partial }] })
      );
    });
    expect(hook.current.presets[0].settings).toMatchObject({
      resizeWidth: 300,
      resizeHeight: 1080,
      cropCustomRatio: { width: 16, height: 9 },
      exportFormat: 'png',
      rotation: 0,
      cropEnabled: false,
    });
  });

  it.each([
    [{ version: 1, presets: [{ name: 'a', settings: null }] }, 'common.preset.invalidFormat'],
    ['not JSON', 'common.preset.invalidJson'],
    [{ version: 2, presets: [] }, 'common.preset.invalidFormat'],
    [{ version: 1 }, 'common.preset.invalidFormat'],
  ])('rejects %j and keeps the current presets', async (content, error) => {
    const hook = setup();
    act(() => void hook.current.addPreset('mine', '', settings));
    await act(async () => {
      expect(await hook.current.importPresets(jsonFile(content))).toEqual({
        success: false,
        count: 0,
        error,
      });
    });
    expect(hook.current.presets.map((p) => p.name)).toEqual(['mine']);
  });

  it('reports a file that cannot be read', async () => {
    vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function (
      this: FileReader
    ) {
      this.dispatchEvent(new ProgressEvent('error'));
    });
    const result = await setup().current.importPresets(jsonFile('{}'));
    expect(result).toEqual({ success: false, count: 0, error: 'common.fileReadFailed' });
  });
});
