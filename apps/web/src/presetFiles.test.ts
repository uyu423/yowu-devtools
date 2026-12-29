import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useDomainPresets } from '@/tools/api-diff/hooks/useDomainPresets';
import { usePipelinePresets as useImagePresets } from '@/tools/image-studio/hooks/usePipelinePresets';
import { usePipelinePresets as useVideoPresets } from '@/tools/video-studio/hooks/usePipelinePresets';

/**
 * Files with presets as v1.19.0 has exported them. Users keep and share them:
 * convert an old format instead of changing the example.
 */
const imageSettings = {
  cropEnabled: true,
  cropAspectRatio: 'custom',
  cropCustomRatio: { width: 21, height: 9 },
  resizeEnabled: true,
  resizeWidth: 1200,
  resizeHeight: 514,
  resizeLockAspect: false,
  resizeMode: 'cover',
  resizeQuality: 'medium',
  rotateEnabled: true,
  rotation: 270,
  flipHorizontal: true,
  flipVertical: false,
  exportFormat: 'webp',
  exportQuality: 70,
  exportSuffix: '-wide',
};
const videoSettings = {
  trimEnabled: true,
  cutEnabled: true,
  cropEnabled: false,
  resizeEnabled: true,
  resizeWidth: 1080,
  resizeHeight: 1920,
  resizeLockAspect: false,
  resizeMode: 'cover',
  exportFormat: 'webm',
  qualityPreset: 'fast',
  exportSuffix: '_reel',
};
const image = {
  id: '1767225600000-abc123def',
  name: 'Banner',
  description: 'For the blog',
  createdAt: 1767225600000,
  settings: imageSettings,
};
const video = {
  id: '1767225600000-def456abc',
  name: 'Reel',
  createdAt: 1767225600000,
  settings: videoSettings,
};
const domain = {
  id: '0b1b1d5e-4c9c-4d3b-9a51-0d3a8c1c7a10',
  title: 'Prod',
  domain: 'https://api.test',
};

interface Preset {
  id: string;
}
type UsePresets = () => {
  presets: Preset[];
  importPresets: (
    file: File
  ) => Promise<{ success: boolean; count: number; error?: string }>;
};

function setup(use: UsePresets) {
  const { result } = renderHook(use);
  const load = async (presets: unknown[]) => {
    const text = JSON.stringify({ version: 1, presets }, null, 2);
    let answer;
    await act(async () => {
      answer = await result.current.importPresets(new File([text], 'p.json'));
    });
    return answer;
  };
  /** Without the ids, which are new after each import */
  const content = () =>
    result.current.presets.map((preset) =>
      JSON.parse(JSON.stringify({ ...preset, id: undefined }))
    );
  return { load, content, ids: () => result.current.presets.map(({ id }) => id) };
}
const withoutId = (preset: Preset) =>
  JSON.parse(JSON.stringify({ ...preset, id: undefined }));

describe.each<[string, UsePresets, Preset, Preset]>([
  ['Image Studio', useImagePresets, image, { ...image, name: 'Other' } as Preset],
  ['Video Studio', useVideoPresets, video, { ...video, name: 'Other' } as Preset],
  ['API Diff', useDomainPresets, domain, { ...domain, title: 'Other' } as Preset],
])('file of %s', (_name, use, preset, other) => {
  it('brings back everything under a new id', async () => {
    const { load, content, ids } = setup(use);
    expect(await load([preset, other])).toEqual({ success: true, count: 2 });
    expect(content()).toEqual([withoutId(preset), withoutId(other)]);
    expect(ids()).not.toContain(preset.id);
    expect(new Set(ids()).size).toBe(2);
  });

  it('leaves out entries that are no presets', async () => {
    const { load, content } = setup(use);
    expect(await load([null, 'text', {}, preset])).toEqual({
      success: true,
      count: 1,
    });
    expect(content()).toEqual([withoutId(preset)]);
  });
});

describe('importing a second file', () => {
  it('adds to the presets of Image Studio and counts all of the file', async () => {
    const { load, content } = setup(useImagePresets);
    const other = { ...image, name: 'Other' };
    await load([image]);
    expect(await load([image, other])).toEqual({ success: true, count: 2 });
    expect(content()).toEqual([withoutId(image), withoutId(other)]);
  });

  it('adds to the presets of Video Studio and counts the new ones', async () => {
    const { load, content } = setup(useVideoPresets);
    const other = { ...video, name: 'Other' };
    await load([video]);
    // Another date alone does not make another preset
    const later = { ...video, createdAt: video.createdAt + 1 };
    expect(await load([later, other])).toEqual({ success: true, count: 1 });
    expect(content()).toEqual([withoutId(video), withoutId(other)]);
  });

  it('replaces the presets of API Diff, even by none', async () => {
    const { load, content } = setup(useDomainPresets);
    const other = { ...domain, title: 'Other' };
    await load([domain]);
    await load([other]);
    expect(content()).toEqual([withoutId(other)]);
    expect(await load([])).toEqual({ success: true, count: 0 });
    expect(content()).toEqual([]);
  });

  it.each<[string, UsePresets, Preset]>([
    ['Image Studio', useImagePresets, image],
    ['Video Studio', useVideoPresets, video],
  ])('refuses a file without presets in %s', async (_name, use, preset) => {
    const { load, content } = setup(use);
    await load([preset]);
    expect(await load([])).toEqual({
      success: false,
      count: 0,
      error: 'common.preset.invalidFormat',
    });
    expect(content()).toEqual([withoutId(preset)]);
  });
});
