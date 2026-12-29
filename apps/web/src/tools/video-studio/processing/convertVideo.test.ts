import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createVideoFile, fakeFFmpeg as fake } from '@/test/fakeFFmpeg';
import { convertVideo } from './convertVideo';
import { cancelFFmpeg, cleanupFFmpeg, isFFmpegLoaded } from './ffmpeg';
import type { OnVideoProgress } from './types';

vi.mock('@ffmpeg/ffmpeg', () => import('@/test/fakeFFmpeg'));
vi.mock('@ffmpeg/util', () => import('@/test/fakeFFmpeg'));

const run = (onProgress?: OnVideoProgress, type?: string) =>
  convertVideo(
    createVideoFile('clip', type),
    {
      outputName: 'output.webm',
      mimeType: 'video/webm',
      getArgs: (inputName) => ['-i', inputName, 'output.webm'],
      outputSeconds: 20,
    },
    onProgress
  );

beforeEach(() => {
  fake.reset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(cleanupFFmpeg);

it.each([
  ['video/mp4', 'input.mp4'],
  ['video/webm', 'input.webm'],
  ['video/ogg', 'input.ogv'],
  ['video/quicktime', 'input.mov'],
  ['video/x-msvideo', 'input.avi'],
  ['video/x-matroska', 'input.mkv'],
  ['video/unknown', 'input.mp4'],
])('stores a %s file as %s', async (type, name) => {
  await run(undefined, type);
  expect(fake.writeFile).toHaveBeenCalledWith(name, new Uint8Array([7, 8]));
  expect(fake.command()).toBe(`-i ${name} output.webm`);
});

it('returns the created file and removes the working files', async () => {
  fake.readFile.mockResolvedValue(new Uint8Array(5));
  expect(await run()).toMatchObject({
    success: true,
    blob: { size: 5, type: 'video/webm' },
  });
  expect(fake.readFile).toHaveBeenCalledWith('output.webm');
  expect(fake.deleteFile.mock.calls).toEqual([['input.mp4'], ['output.webm']]);
  expect(isFFmpegLoaded()).toBe(true);
});

it('reports the stages in order, and the time while FFmpeg works', async () => {
  fake.exec.mockImplementation(async () => {
    fake.log('time=00:00:05.00');
    return 0;
  });
  const onProgress = vi.fn<OnVideoProgress>();
  await run(onProgress);
  const updates = onProgress.mock.calls.map(([progress]) => progress);
  expect([...new Set(updates.map(({ stage }) => stage))]).toEqual([
    'loading-engine',
    'preparing',
    'processing',
    'finalizing',
    'complete',
  ]);
  expect(updates.filter(({ time }) => time)).toEqual([
    { stage: 'processing', progress: 25, time: { done: 5, total: 20 } },
  ]);
});

describe('failures', () => {
  const failsWith = (error: unknown) => () => fake.exec.mockRejectedValue(error);

  it.each([
    [
      'an exit code',
      () => fake.exec.mockResolvedValue(1),
      'commandFailed',
      'FFmpeg exit code 1',
    ],
    ['an unknown error', failsWith('boom'), 'commandFailed', 'boom'],
    [
      'exhausted memory',
      failsWith(new Error('out of memory')),
      'outOfMemory',
      'out of memory',
    ],
    [
      'an access outside of the memory',
      failsWith(new Error('memory access out of bounds')),
      'outOfMemory',
      'memory access out of bounds',
    ],
    [
      'a crash of the engine',
      failsWith(Object.assign(new Error('unreachable'), { name: 'RuntimeError' })),
      'outOfMemory',
      'unreachable',
    ],
    [
      'a crash that arrives as text',
      failsWith('RuntimeError: unreachable'),
      'outOfMemory',
      'RuntimeError: unreachable',
    ],
  ])('reports %s and discards the engine', async (_, fail, code, detail) => {
    fail();
    expect(await run()).toEqual({ success: false, code, detail });
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    expect(isFFmpegLoaded()).toBe(false);
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      'no file',
      () => fake.readFile.mockRejectedValue(new Error('ENOENT')),
      'Error: ENOENT',
    ],
    [
      'an empty file',
      () => fake.readFile.mockResolvedValue(new Uint8Array()),
      'noOutput',
    ],
  ])('reports %s, cleans up and keeps the engine', async (_, fail, detail) => {
    fail();
    fake.deleteFile.mockRejectedValue(new Error('ENOENT'));
    expect(await run()).toEqual({ success: false, code: 'noOutput', detail });
    expect(fake.deleteFile.mock.calls).toEqual([
      ['input.mp4'],
      ['output.webm'],
    ]);
    expect(isFFmpegLoaded()).toBe(true);
  });

  it('reports an engine that does not load', async () => {
    fake.load.mockRejectedValue(new Error('blocked'));
    expect(await run()).toEqual({
      success: false,
      code: 'engineNotLoaded',
      detail: 'blocked',
    });
    expect(fake.writeFile).not.toHaveBeenCalled();
  });
});

describe('cancellation', () => {
  const cancelled = { success: false, code: 'cancelled', detail: 'cancelled' };
  afterEach(() => expect(console.error).not.toHaveBeenCalled());

  it('stops before the command when cancelled while the file is copied', async () => {
    fake.writeFile.mockImplementation(async () => cancelFFmpeg());
    expect(await run()).toEqual(cancelled);
    expect(fake.exec).not.toHaveBeenCalled();
  });

  it('does not read the output when cancelled during the command', async () => {
    fake.exec.mockImplementation(async () => {
      cancelFFmpeg();
      return 1;
    });
    expect(await run()).toEqual(cancelled);
    expect(fake.readFile).not.toHaveBeenCalled();
  });

  it('is no failure when the terminated engine throws', async () => {
    fake.exec.mockImplementation(async () => {
      cancelFFmpeg();
      throw new Error('called FFmpeg.terminate()');
    });
    expect(await run()).toEqual(cancelled);
  });

  it('withholds a finished file when cancelled at the last moment', async () => {
    fake.deleteFile.mockImplementation(async () => cancelFFmpeg());
    const onProgress = vi.fn();
    expect(await run(onProgress)).toEqual(cancelled);
    expect(onProgress).not.toHaveBeenCalledWith(
      expect.objectContaining({ stage: 'complete' })
    );
  });

  it('does not stop work that starts afterwards', async () => {
    fake.hold();
    const first = run();
    await vi.waitFor(() => expect(fake.exec).toHaveBeenCalled());
    cancelFFmpeg();
    fake.exec.mockResolvedValue(0);
    const second = run();
    expect(await first).toEqual(cancelled);
    expect(await second).toMatchObject({ success: true });
  });
});
