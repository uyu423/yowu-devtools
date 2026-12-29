import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { useDomainPresets } from '.';

const KEY = STORAGE_KEYS.apiDiff.domainPresets;
const stored = () => JSON.parse(localStorage.getItem(KEY)!);
const file = (content: string) => new File([content], 'presets.json');
const originalCreate = URL.createObjectURL;
const originalRevoke = URL.revokeObjectURL;

afterEach(() => {
  URL.createObjectURL = originalCreate;
  URL.revokeObjectURL = originalRevoke;
});

describe('useDomainPresets', () => {
  it('adds trimmed presets and persists them for the next visit', () => {
    const first = renderHook(() => useDomainPresets());
    act(() => void first.result.current.addPreset('  Prod ', ' https://api.dev '));
    expect(stored()).toEqual({
      version: 1,
      presets: [{ id: expect.any(String), title: 'Prod', domain: 'https://api.dev' }],
    });
    first.unmount();
    const second = renderHook(() => useDomainPresets());
    expect(second.result.current.presets).toMatchObject([
      { title: 'Prod', domain: 'https://api.dev' },
    ]);
  });

  it('updates only the given fields of the given preset', () => {
    const { result } = renderHook(() => useDomainPresets());
    act(() => void result.current.addPreset('A', 'https://a.dev'));
    act(() => void result.current.addPreset('B', 'https://b.dev'));
    const [a, b] = result.current.presets;
    act(() => result.current.updatePreset(a.id, { title: ' A2 ' }));
    act(() => result.current.updatePreset(b.id, { domain: ' https://b2.dev ' }));
    expect(result.current.presets).toEqual([
      { id: a.id, title: 'A2', domain: 'https://a.dev' },
      { id: b.id, title: 'B', domain: 'https://b2.dev' },
    ]);
  });

  it('removes one preset, then clears all', () => {
    const { result } = renderHook(() => useDomainPresets());
    for (const name of ['A', 'B', 'C']) {
      act(() => void result.current.addPreset(name, `https://${name}.dev`));
    }
    act(() => result.current.removePreset(result.current.presets[1].id));
    expect(result.current.presets.map((p) => p.title)).toEqual(['A', 'C']);
    act(() => result.current.clearAllPresets());
    expect(result.current.presets).toEqual([]);
    expect(stored().presets).toEqual([]);
  });

  it.each(['{broken', '{"version":2,"presets":[{}]}', '{"version":1,"presets":"no"}'])(
    'starts empty when storage holds %s',
    (content) => {
      localStorage.setItem(KEY, content);
      expect(renderHook(() => useDomainPresets()).result.current.presets).toEqual([]);
    }
  );

  it('keeps presets in memory when storage is full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const { result } = renderHook(() => useDomainPresets());
    act(() => void result.current.addPreset('A', 'https://a.dev'));
    expect(result.current.presets).toHaveLength(1);
  });

  it('exports a file that can be imported again', async () => {
    let exported: Blob | undefined;
    URL.createObjectURL = (blob) => {
      exported = blob as Blob;
      return 'blob:presets';
    };
    const revoke = (URL.revokeObjectURL = vi.fn());
    let download = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      download = `${this.href} ${this.download}`;
    });

    const source = renderHook(() => useDomainPresets());
    act(() => void source.result.current.addPreset('A', 'https://a.dev'));
    act(() => source.result.current.exportPresets());
    expect(download).toMatch(/^blob:presets domain-presets-\d{4}-\d\d-\d\d\.json$/);
    expect(revoke).toHaveBeenCalledWith('blob:presets');
    act(() => source.result.current.clearAllPresets());

    await act(async () => {
      expect(
        await source.result.current.importPresets(new File([exported!], 'p.json'))
      ).toEqual({ success: true, count: 1 });
    });
    expect(source.result.current.presets).toMatchObject([
      { title: 'A', domain: 'https://a.dev' },
    ]);
  });

  it('replaces presets on import and skips invalid entries', async () => {
    const { result } = renderHook(() => useDomainPresets());
    act(() => void result.current.addPreset('Old', 'https://old.dev'));
    const presets = [
      { id: 'dup', title: ' New ', domain: ' https://new.dev ' },
      { id: 'dup', title: 'Other', domain: 'https://other.dev' },
      { title: 'No domain' },
      null,
      'text',
    ];
    await act(async () => {
      expect(
        await result.current.importPresets(file(JSON.stringify({ version: 1, presets })))
      ).toEqual({ success: true, count: 2 });
    });
    expect(result.current.presets).toMatchObject([
      { title: 'New', domain: 'https://new.dev' },
      { title: 'Other', domain: 'https://other.dev' },
    ]);
    expect(new Set(result.current.presets.map((p) => p.id)).size).toBe(2);
  });

  it('rejects unusable files and keeps the current presets', async () => {
    const { result } = renderHook(() => useDomainPresets());
    act(() => void result.current.addPreset('Keep', 'https://keep.dev'));
    expect(await result.current.importPresets(file('{"version":9}'))).toEqual({
      success: false,
      count: 0,
      error: 'common.preset.invalidFormat',
    });
    expect(await result.current.importPresets(file('nope'))).toEqual({
      success: false,
      count: 0,
      error: 'common.preset.invalidJson',
    });
    vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function (this: FileReader) {
      this.onerror?.(new ProgressEvent('error') as ProgressEvent<FileReader>);
    });
    expect(await result.current.importPresets(file('{}'))).toEqual({
      success: false,
      count: 0,
      error: 'common.fileReadFailed',
    });
    expect(result.current.presets.map((p) => p.title)).toEqual(['Keep']);
  });
});
