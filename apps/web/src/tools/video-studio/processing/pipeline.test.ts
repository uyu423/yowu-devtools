import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cancelFFmpeg,
  cleanupFFmpeg,
  downloadMultiple,
  executeVideoPipeline,
  getOutputDuration,
  isFFmpegLoaded,
  resetCancelledState,
  type VideoPipelineConfig,
  type VideoProcessingProgress,
} from '.';

const fake = vi.hoisted(() => {
  type LogHandler = (event: { message: string }) => void;
  const calls = {
    load: vi.fn(),
    exec: vi.fn(),
    writeFile: vi.fn(),
    readFile: vi.fn(),
    deleteFile: vi.fn(),
    terminate: vi.fn(),
    toBlobURL: vi.fn(),
  };
  const logHandlers: LogHandler[] = [];
  class FFmpeg {
    load = calls.load;
    exec = calls.exec;
    writeFile = calls.writeFile;
    readFile = calls.readFile;
    deleteFile = calls.deleteFile;
    terminate = calls.terminate;
    on(event: string, handler: LogHandler) {
      if (event === 'log') logHandlers.push(handler);
    }
  }
  const reset = () => {
    logHandlers.length = 0;
    Object.values(calls).forEach((fn) => fn.mockReset());
    calls.exec.mockResolvedValue(0);
    calls.readFile.mockResolvedValue(new Uint8Array([1, 2, 3]));
    calls.toBlobURL.mockImplementation(async (url: string) => `blob:${url}`);
  };
  return { ...calls, FFmpeg, logHandlers, reset };
});
vi.mock('@ffmpeg/ffmpeg', () => ({ FFmpeg: fake.FFmpeg }));
vi.mock('@ffmpeg/util', () => ({ toBlobURL: fake.toBlobURL }));

const base: VideoPipelineConfig = {
  trim: { enabled: false, start: 0, end: 0 },
  cut: { enabled: false, segments: [] },
  crop: { enabled: false, area: null },
  resize: { enabled: false, width: 1280, height: 720, mode: 'stretch' },
  export: { format: 'mp4', qualityPreset: 'balanced', fileName: 'out.mp4' },
};
const MP4 = '-c:v libx264 -preset medium -crf 23 -c:a aac -b:a 128k -y output.mp4';

const video = (type = 'video/mp4') => {
  const file = new File(['data'], 'clip', { type });
  file.arrayBuffer = async () => new Uint8Array([7, 8]).buffer;
  return file;
};
const run = (config: Partial<VideoPipelineConfig> = {}, type?: string) =>
  executeVideoPipeline(video(type), { ...base, ...config });
/** The command of the last run; none of the arguments contain spaces. */
const command = () => (fake.exec.mock.lastCall![0] as string[]).join(' ');

beforeEach(fake.reset);
afterEach(() => {
  cleanupFFmpeg();
  resetCancelledState();
});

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
      export: { format: 'webm', qualityPreset: 'fast', fileName: 'x.webm' },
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

  it.each([
    ['video/webm', 'input.webm'],
    ['video/ogg', 'input.ogv'],
    ['video/quicktime', 'input.mov'],
    ['video/x-msvideo', 'input.avi'],
    ['video/x-matroska', 'input.mkv'],
    ['video/unknown', 'input.mp4'],
  ])('stores a %s file as %s', async (type, name) => {
    await run({}, type);
    expect(fake.writeFile).toHaveBeenCalledWith(name, new Uint8Array([7, 8]));
    expect(command()).toBe(`-i ${name} ${MP4}`);
  });
});

describe('result', () => {
  it('returns the encoded file and removes the working files', async () => {
    fake.readFile.mockResolvedValue(new Uint8Array(5));
    const result = await run({ export: { ...base.export, format: 'webm' } });
    expect(result).toMatchObject({
      success: true,
      metadata: { format: 'webm', size: 5 },
    });
    expect(result.blobs).toHaveLength(1);
    expect(result.blobs![0]).toMatchObject({ size: 5, type: 'video/webm' });
    expect(fake.readFile).toHaveBeenCalledWith('output.webm');
    expect(fake.deleteFile.mock.calls).toEqual([['input.mp4'], ['output.webm']]);
  });

  it('reports the stages in order', async () => {
    const stages: string[] = [];
    await executeVideoPipeline(video(), base, (p) => {
      if (stages.at(-1) !== p.stage) stages.push(p.stage);
    });
    expect(stages).toEqual([
      'loading-engine',
      'preparing',
      'processing',
      'finalizing',
      'complete',
    ]);
  });

  it.each([
    ['the whole video', false, 10],
    ['the trimmed range', true, 50],
  ])('measures progress against %s', async (_, enabled, percent) => {
    const updates: VideoProcessingProgress[] = [];
    fake.exec.mockImplementation(async () => {
      fake.logHandlers.forEach((handler) => handler({ message: 'time=00:00:10.00' }));
      return 0;
    });
    await executeVideoPipeline(
      video(),
      { ...base, trim: { enabled, start: 5, end: 25 } },
      (p) => updates.push(p),
      100
    );
    expect(updates.filter((p) => p.message.startsWith('Processing: '))).toMatchObject([
      { stage: 'processing', progress: percent },
    ]);
  });
});

describe('failures', () => {
  it.each([
    ['an exit code', () => fake.exec.mockResolvedValue(1), 'FFmpeg command failed with exit code 1'],
    ['a memory error', () => fake.exec.mockRejectedValue(new Error('out of memory')), 'out of memory'],
    [
      'a wasm crash',
      () => fake.exec.mockRejectedValue(new Error('RuntimeError: unreachable')),
      'RuntimeError: unreachable',
    ],
  ])('reports %s and discards the engine', async (_, fail, message) => {
    fail();
    const onProgress = vi.fn();
    await expect(executeVideoPipeline(video(), base, onProgress)).resolves.toEqual({
      success: false,
      error: message,
    });
    expect(onProgress).toHaveBeenLastCalledWith({ stage: 'error', progress: 0, message });
    expect(isFFmpegLoaded()).toBe(false);
  });

  it('keeps the engine after an error that did not damage it', async () => {
    fake.readFile.mockRejectedValue(new Error('File not found'));
    await expect(run()).resolves.toEqual({ success: false, error: 'File not found' });
    expect(isFFmpegLoaded()).toBe(true);
  });

  it('describes a thrown value that is not an Error', async () => {
    fake.writeFile.mockRejectedValue('boom');
    const onProgress = vi.fn();
    const result = await executeVideoPipeline(video(), base, onProgress);
    expect(result).toEqual({ success: false, error: 'Unknown error occurred' });
    expect(onProgress).toHaveBeenLastCalledWith(
      expect.objectContaining({ stage: 'error', message: 'Processing failed' })
    );
  });
});

describe('cancellation', () => {
  const cancelled = { success: false, error: 'Operation cancelled' };

  it('stops before encoding when cancelled while the file is copied', async () => {
    fake.writeFile.mockImplementation(async () => cancelFFmpeg());
    await expect(run()).resolves.toEqual(cancelled);
    expect(fake.exec).not.toHaveBeenCalled();
  });

  it('does not read the output when cancelled during encoding', async () => {
    fake.exec.mockImplementation(async () => {
      cancelFFmpeg();
      return 1;
    });
    await expect(run()).resolves.toEqual(cancelled);
    expect(fake.readFile).not.toHaveBeenCalled();
  });

  it('reports a cancellation when the terminated engine throws', async () => {
    fake.exec.mockImplementation(async () => {
      cancelFFmpeg();
      throw new Error('called FFmpeg.terminate()');
    });
    const onProgress = vi.fn();
    await expect(executeVideoPipeline(video(), base, onProgress)).resolves.toEqual(cancelled);
    expect(onProgress).toHaveBeenLastCalledWith(
      expect.objectContaining({ stage: 'error', message: 'Operation cancelled' })
    );
  });

  it('withholds a finished file when cancelled at the last moment', async () => {
    fake.deleteFile.mockImplementation(async () => cancelFFmpeg());
    const onProgress = vi.fn();
    await expect(executeVideoPipeline(video(), base, onProgress)).resolves.toEqual(cancelled);
    expect(onProgress).not.toHaveBeenCalledWith(
      expect.objectContaining({ stage: 'complete' })
    );
  });
});

describe('downloadMultiple', () => {
  beforeEach(() => {
    let count = 0;
    URL.createObjectURL = vi.fn(() => `blob:${++count}`);
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    Reflect.deleteProperty(URL, 'createObjectURL');
    Reflect.deleteProperty(URL, 'revokeObjectURL');
  });

  it('downloads each clip under a numbered name and frees its URL', () => {
    const clicked: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      expect(this.isConnected).toBe(true);
      clicked.push(`${this.href} ${this.download}`);
    });
    downloadMultiple([new Blob(['a']), new Blob(['b'])], 'clip', 'webm');
    expect(clicked).toEqual(['blob:1 clip_part1.webm', 'blob:2 clip_part2.webm']);
    expect(vi.mocked(URL.revokeObjectURL).mock.calls).toEqual([['blob:1'], ['blob:2']]);
    expect(document.querySelector('a')).toBeNull();
  });
});
