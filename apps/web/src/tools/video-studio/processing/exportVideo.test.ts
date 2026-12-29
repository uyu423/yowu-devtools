import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createVideoFile, fakeFFmpeg as fake } from '@/test/fakeFFmpeg';
import { exportVideo } from './exportVideo';
import { cleanupFFmpeg } from './ffmpeg';
import { getOutputDuration } from './timeline';
import type { VideoPipelineConfig, VideoProgress } from './types';

vi.mock('@ffmpeg/ffmpeg', () => import('@/test/fakeFFmpeg'));
vi.mock('@ffmpeg/util', () => import('@/test/fakeFFmpeg'));

const base: VideoPipelineConfig = {
  trim: { enabled: false, start: 0, end: 0 },
  cut: { enabled: false, segments: [] },
  crop: { enabled: false, area: null },
  resize: { enabled: false, width: 1280, height: 720, mode: 'stretch' },
  export: { format: 'mp4', qualityPreset: 'balanced' },
};
const MP4 = '-c:v libx264 -preset medium -crf 23 -c:a aac -b:a 128k -y output.mp4';

const run = (config: Partial<VideoPipelineConfig> = {}) =>
  exportVideo(createVideoFile(), { ...base, ...config });
const command = fake.command;

beforeEach(fake.reset);
afterEach(cleanupFFmpeg);

describe('FFmpeg command', () => {
  it('only re-encodes when no step is enabled', async () => {
    await run();
    expect(fake.exec.mock.lastCall![0]).toEqual([
      '-i', 'input.mp4',
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '23',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-y', 'output.mp4',
    ]);
  });

  it('seeks to the trim range before reading the input', async () => {
    await run({ trim: { enabled: true, start: 1.5, end: 4 } });
    expect(command()).toBe(`-ss 1.5 -to 4 -i input.mp4 ${MP4}`);
  });

  it('does not trim an empty range', async () => {
    await run({ trim: { enabled: true, start: 0, end: 0 } });
    expect(command()).toBe(`-i input.mp4 ${MP4}`);
  });

  it('crops with size first and position second', async () => {
    await run({
      crop: { enabled: true, area: { x: 10, y: 20, width: 640, height: 360 } },
    });
    expect(command()).toBe(`-i input.mp4 -vf crop=640:360:10:20 ${MP4}`);
  });

  it('skips cropping until an area is chosen', async () => {
    await run({ crop: { enabled: true, area: null } });
    expect(command()).toBe(`-i input.mp4 ${MP4}`);
  });

  it('stretches to the exact size', async () => {
    await run({ resize: { enabled: true, width: 640, height: 480, mode: 'stretch' } });
    expect(command()).toBe(`-i input.mp4 -vf scale=640:480,setsar=1 ${MP4}`);
  });

  it('contain shrinks into the box and centres the picture with padding', async () => {
    await run({ resize: { enabled: true, width: 720, height: 1280, mode: 'contain' } });
    expect(command()).toBe(
      "-i input.mp4 -vf scale='min(720,iw)':'min(1280,ih)':" +
        'force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2 ' +
        MP4
    );
  });

  it('cover fills the box before cropping the overflow', async () => {
    await run({ resize: { enabled: true, width: 720, height: 720, mode: 'cover' } });
    expect(command()).toBe(
      '-i input.mp4 -vf scale=720:720:force_original_aspect_ratio=increase,crop=720:720 ' + MP4
    );
  });

  it.each([
    ['stretch', 'scale=854:480,setsar=1'],
    ['cover', 'scale=854:480:force_original_aspect_ratio=increase,crop=854:480'],
  ] as const)('rounds an odd %s size to even numbers', async (mode, filter) => {
    await run({ resize: { enabled: true, width: 853, height: 479.6, mode } });
    expect(command()).toBe(`-i input.mp4 -vf ${filter} ${MP4}`);
  });

  it('never scales to nothing', async () => {
    await run({ resize: { enabled: true, width: 1, height: 0, mode: 'stretch' } });
    expect(command()).toContain('scale=2:2,setsar=1 ');
  });

  it.each([
    ['an odd source for MP4', 'mp4', 853, '-vf crop=852:480:0:0 '],
    ['not an even source', 'mp4', 854, ''],
    ['not an odd source for WebM', 'webm', 853, ''],
  ] as const)('drops the odd pixel column: %s', async (_, format, width, filter) => {
    await run({ source: { width, height: 480 }, export: { ...base.export, format } });
    expect(command()).toContain(`-i input.mp4 ${filter}-c:v`);
  });

  describe('removing segments', () => {
    const cut = (...ranges: [number, number][]) => ({
      enabled: true,
      segments: ranges.map(([start, end], i) => ({ id: String(i), start, end })),
    });
    const filters = (kept: string, time: string) => [
      `select='${kept}',setpts='${time}'`,
      `asetnsamples=n=128:p=0,aselect='${kept}',asetpts='${time}'`,
    ];
    const option = (name: string) => {
      const args = fake.exec.mock.lastCall![0] as string[];
      return args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
    };

    it('drops picture and sound and closes the gaps', async () => {
      await run({ cut: cut([5, 6.5], [2, 3]) });
      const [video, audio] = filters(
        'not(gte(t,2)*lt(t,3)+gte(t,5)*lt(t,6.5))',
        'PTS-(gte(T,3)*1+gte(T,6.5)*1.5)/TB'
      );
      expect(option('-vf')).toBe(video);
      expect(option('-af')).toBe(audio);
    });

    it('joins overlapping segments and ignores empty or reversed ones', async () => {
      await run({ cut: cut([2, 4], [3, 6], [3, 3.5], [8, 8], [9, 7]) });
      expect(option('-vf')).toBe(filters('not(gte(t,2)*lt(t,6))', 'PTS-(gte(T,6)*4)/TB')[0]);
    });

    it('counts from the trimmed start, and cuts before crop and resize', async () => {
      await run({
        trim: { enabled: true, start: 4, end: 9 },
        cut: cut([1, 3], [2, 5], [6, 7]),
        crop: { enabled: true, area: { x: 0, y: 0, width: 640, height: 360 } },
        resize: { enabled: true, width: 320, height: 180, mode: 'stretch' },
      });
      // Source 1-5 is second 0-1 of the trimmed video, 6-7 is 2-3
      const [video, audio] = filters(
        'not(gte(t,0)*lt(t,1)+gte(t,2)*lt(t,3))',
        'PTS-(gte(T,1)*1+gte(T,3)*1)/TB'
      );
      expect(option('-vf')).toBe(`${video},crop=640:360:0:0,scale=320:180,setsar=1`);
      expect(option('-af')).toBe(audio);
      expect(command()).toMatch(/^-ss 4 -to 9 -i /);
    });

    it.each([
      ['the step is off', { ...cut([1, 2]), enabled: false }],
      ['there are no segments', cut()],
      ['the segments are outside the trimmed range', cut([0, 1], [9, 10])],
    ])('changes nothing when %s', async (_, segments) => {
      await run({ trim: { enabled: true, start: 2, end: 8 }, cut: segments });
      expect(command()).toBe(`-ss 2 -to 8 -i input.mp4 ${MP4}`);
    });

    it('knows how long the result will be', () => {
      const trim = { enabled: true, start: 4, end: 9 };
      expect(getOutputDuration(base, 60)).toBe(60);
      expect(getOutputDuration({ ...base, trim }, 60)).toBe(5);
      expect(getOutputDuration({ ...base, cut: cut([0, 10], [55, 70]) }, 60)).toBe(45);
      expect(getOutputDuration({ ...base, trim, cut: cut([1, 5], [6, 7]) }, 60)).toBe(3);
      expect(getOutputDuration({ ...base, cut: cut([0, 40], [30, 60]) }, 60)).toBe(0);
    });
  });

  it('combines trim, crop and resize, cropping before scaling', async () => {
    await run({
      trim: { enabled: true, start: 0, end: 12.5 },
      crop: { enabled: true, area: { x: 0, y: 60, width: 1920, height: 960 } },
      resize: { enabled: true, width: 960, height: 480, mode: 'stretch' },
      export: { format: 'webm', qualityPreset: 'fast' },
    });
    expect(command()).toBe(
      '-ss 0 -to 12.5 -i input.mp4 -vf crop=1920:960:0:60,scale=960:480,setsar=1 ' +
        '-c:v libvpx -crf 28 -b:v 1M -c:a libvorbis -b:a 128k -y output.webm'
    );
  });

  it.each([
    ['fast', 'veryfast', '28'],
    ['high', 'slow', '18'],
  ] as const)('encodes the %s preset with %s / CRF %s', async (preset, speed, crf) => {
    await run({ export: { ...base.export, qualityPreset: preset } });
    expect(command()).toContain(`-preset ${speed} -crf ${crf} `);
  });
});

it.each([
  ['mp4', 'output.mp4', 'video/mp4'],
  ['webm', 'output.webm', 'video/webm'],
] as const)('returns a file of the format %s', async (format, name, type) => {
  const result = await run({ export: { ...base.export, format } });
  expect(result).toMatchObject({ success: true, blob: { size: 3, type } });
  expect(fake.readFile).toHaveBeenCalledWith(name);
});

it.each([
  ['the whole video', false, 10, 100],
  ['the trimmed range', true, 50, 20],
])('measures progress against %s', async (_, enabled, progress, total) => {
  const updates: VideoProgress[] = [];
  fake.exec.mockImplementation(async () => {
    fake.log('time=00:00:10.00');
    return 0;
  });
  await exportVideo(
    createVideoFile(),
    { ...base, trim: { enabled, start: 5, end: 25 } },
    (update) => updates.push(update),
    100
  );
  expect(updates.filter(({ time }) => time)).toEqual([
    { stage: 'processing', progress, time: { done: 10, total } },
  ]);
});
