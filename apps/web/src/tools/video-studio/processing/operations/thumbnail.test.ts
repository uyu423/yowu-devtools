import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanupFFmpeg, extractThumbnail, isFFmpegLoaded } from '..';
import type { ThumbnailConfig } from '..';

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

const video = (type = 'video/mp4') => {
  const file = new File(['data'], 'clip', { type });
  file.arrayBuffer = async () => new Uint8Array([7, 8]).buffer;
  return file;
};
const config: ThumbnailConfig = { time: 2.5, format: 'png', fileName: 'x.png' };
const command = () => (fake.exec.mock.lastCall![0] as string[]).join(' ');

beforeEach(() => {
  fake.reset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(cleanupFFmpeg);

describe('FFmpeg command', () => {
  it.each([
    ['png', '-y thumbnail.png'],
    ['jpeg', '-f image2 -y thumbnail.jpg'],
    ['webp', '-c:v libwebp -lossless 0 -compression_level 4 -y thumbnail.webp'],
  ] as const)('extracts one %s frame at the chosen time', async (format, tail) => {
    await extractThumbnail(video(), { ...config, format });
    expect(command()).toBe(`-ss 2.5 -i input.mp4 -vframes 1 -q:v 2 ${tail}`);
  });

  it('treats a negative time as the start of the video', async () => {
    await extractThumbnail(video(), { ...config, time: -3 });
    expect(command()).toMatch(/^-ss 0 -i /);
  });

  it.each([
    ['video/quicktime', 'input.mov'],
    ['video/other', 'input.mp4'],
  ])('stores a %s file as %s', async (type, name) => {
    await extractThumbnail(video(type), config);
    expect(fake.writeFile).toHaveBeenCalledWith(name, new Uint8Array([7, 8]));
    expect(command()).toContain(`-i ${name} `);
  });
});

it('returns the image and removes the working files', async () => {
  const onProgress = vi.fn();
  const result = await extractThumbnail(video(), { ...config, format: 'jpeg' }, onProgress);
  expect(result).toMatchObject({ success: true, metadata: { format: 'jpeg', size: 3 } });
  expect(result.blobs![0]).toMatchObject({ size: 3, type: 'image/jpeg' });
  expect(fake.readFile).toHaveBeenCalledWith('thumbnail.jpg');
  expect(fake.deleteFile.mock.calls.slice(-2)).toEqual([['input.mp4'], ['thumbnail.jpg']]);
  expect(onProgress).toHaveBeenLastCalledWith({
    stage: 'complete',
    progress: 100,
    message: 'Thumbnail extracted!',
  });
});

describe('failures', () => {
  const beyondEnd =
    'Failed to extract frame. The seek time may be beyond the video duration.';
  const tooLarge =
    'Video file is too large. Try a smaller video file or a different time position.';

  it.each([
    ['no output file', () => fake.readFile.mockRejectedValue(new Error('ENOENT')), beyondEnd],
    [
      'an empty image',
      () => fake.readFile.mockResolvedValue(new Uint8Array()),
      'Extracted frame is empty. Try a different time position.',
    ],
    [
      'an exit code',
      () => fake.exec.mockResolvedValue(1),
      'FFmpeg command failed with exit code 1',
    ],
    ['a thrown value that is not an Error', () => fake.exec.mockRejectedValue('x'), 'Extraction failed'],
  ])('explains %s, cleans up and keeps the engine', async (_, fail, error) => {
    fail();
    const onProgress = vi.fn();
    await expect(extractThumbnail(video(), config, onProgress)).resolves.toEqual({
      success: false,
      error,
    });
    expect(onProgress).toHaveBeenLastCalledWith({ stage: 'error', progress: 0, message: error });
    expect(fake.deleteFile.mock.calls.slice(-2)).toEqual([['input.mp4'], ['thumbnail.png']]);
    expect(isFFmpegLoaded()).toBe(true);
  });

  it.each([
    ['memory access', new Error('memory access out of bounds')],
    ['exhausted memory', new Error('out of memory')],
    ['wasm runtime', Object.assign(new Error('unreachable'), { name: 'RuntimeError' })],
  ])('turns a %s error into advice and discards the engine', async (_, error) => {
    fake.exec.mockRejectedValue(error);
    await expect(extractThumbnail(video(), config)).resolves.toEqual({
      success: false,
      error: tooLarge,
    });
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    expect(isFFmpegLoaded()).toBe(false);
  });

  it('reports an engine that does not load', async () => {
    fake.load.mockRejectedValue(new Error('blocked'));
    await expect(extractThumbnail(video(), config)).resolves.toEqual({
      success: false,
      error: 'Failed to load FFmpeg: blocked',
    });
    expect(fake.deleteFile).not.toHaveBeenCalled();
  });
});
