import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeFFmpeg as fake } from '@/test/fakeFFmpeg';
import {
  cancelFFmpeg,
  cleanupFFmpeg,
  getFFmpeg,
  isFFmpegLoaded,
  runCommand,
  trackCancel,
} from './ffmpeg';
import type { VideoProgress } from './types';

vi.mock('@ffmpeg/ffmpeg', () => import('@/test/fakeFFmpeg'));
vi.mock('@ffmpeg/util', () => import('@/test/fakeFFmpeg'));

beforeEach(fake.reset);
afterEach(cleanupFFmpeg);

describe('loading the engine', () => {
  it('loads the locally hosted core and reports rising progress', async () => {
    const progress: VideoProgress[] = [];
    expect(isFFmpegLoaded()).toBe(false);
    await getFFmpeg((p) => progress.push(p));

    expect(fake.toBlobURL.mock.calls).toEqual([
      ['/ffmpeg/ffmpeg-core.js', 'text/javascript'],
      ['/ffmpeg/ffmpeg-core.wasm', 'application/wasm'],
    ]);
    expect(fake.load).toHaveBeenCalledWith({
      coreURL: 'blob:/ffmpeg/ffmpeg-core.js',
      wasmURL: 'blob:/ffmpeg/ffmpeg-core.wasm',
    });
    expect(new Set(progress.map((p) => p.stage))).toEqual(
      new Set(['loading-engine'])
    );
    const values = progress.map((p) => p.progress);
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(values.at(-1)).toBe(100);
    expect(isFFmpegLoaded()).toBe(true);
  });

  it('loads once and reuses the instance', async () => {
    const one = await getFFmpeg();
    const two = await getFFmpeg();
    expect(two).toBe(one);
    expect(fake.load).toHaveBeenCalledTimes(1);
  });

  it('shares one load between simultaneous callers', async () => {
    const onProgress = vi.fn();
    const [one, two, three] = await Promise.all([
      getFFmpeg(),
      getFFmpeg(onProgress, 10),
      getFFmpeg(),
    ]);
    expect(two).toBe(one);
    expect(three).toBe(one);
    expect(fake.load).toHaveBeenCalledTimes(1);

    fake.log('time=00:00:05.00');
    expect(onProgress).toHaveBeenCalledWith(
      expect.objectContaining({ progress: 50 })
    );
  });

  it('fails every waiting caller when the load fails', async () => {
    fake.load.mockRejectedValue(new Error('no wasm'));
    const results = await Promise.allSettled([getFFmpeg(), getFFmpeg()]);
    const failure = {
      status: 'rejected',
      reason: { code: 'engineNotLoaded', message: 'no wasm' },
    };
    expect(results).toMatchObject([failure, failure]);
    expect(isFFmpegLoaded()).toBe(false);
  });

  it('can load again after a failure', async () => {
    fake.toBlobURL.mockRejectedValueOnce('offline');
    await expect(getFFmpeg()).rejects.toMatchObject({
      code: 'engineNotLoaded',
      message: 'offline',
    });
    await getFFmpeg();
    expect(isFFmpegLoaded()).toBe(true);
  });

  it.each([
    ['the files are downloaded', fake.toBlobURL],
    ['the engine starts', fake.load],
  ])('stops when cancelled while %s, and loads a new one', async (_, step) => {
    step.mockImplementationOnce(async () => {
      await null;
      cancelFFmpeg();
    });
    await expect(getFFmpeg()).rejects.toMatchObject({ code: 'cancelled' });
    expect(isFFmpegLoaded()).toBe(false);
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    await getFFmpeg();
    expect(isFFmpegLoaded()).toBe(true);
  });
});

describe('progress from FFmpeg log lines', () => {
  it.each([
    ['frame=1 time=00:00:05.00 bitrate=1k', 20, 25, 5],
    ['time=01:01:01.00 speed=2x', 7322, 50, 3661],
    ['time=1:30.00', 120, 75, 90],
    ['time=3.00', 12, 25, 3],
  ])('reads %j of %d seconds as %d%%', async (line, total, percent, done) => {
    const onProgress = vi.fn();
    await getFFmpeg(onProgress, total);
    onProgress.mockClear();
    fake.log(line);
    expect(onProgress.mock.calls).toEqual([
      [{ stage: 'processing', progress: percent, time: { done, total } }],
    ]);
  });

  it('stays below 100% until the output is finished', async () => {
    const onProgress = vi.fn();
    await getFFmpeg(onProgress, 10);
    fake.log('time=00:00:10.40');
    expect(onProgress).toHaveBeenLastCalledWith(
      expect.objectContaining({ progress: 99 })
    );
  });

  it('ignores lines without a time', async () => {
    const onProgress = vi.fn();
    await getFFmpeg(onProgress, 10);
    onProgress.mockClear();
    fake.log('Stream mapping:');
    fake.log('frame=0 time=N/A bitrate=N/A');
    expect(onProgress).not.toHaveBeenCalled();
  });

  it('measures against the new duration when the instance is reused', async () => {
    await getFFmpeg();
    const onProgress = vi.fn();
    await getFFmpeg(onProgress, 40);
    fake.log('time=00:00:10.00');
    expect(onProgress).toHaveBeenCalledWith({
      stage: 'processing',
      progress: 25,
      time: { done: 10, total: 40 },
    });
  });

  it('reports only to the latest caller, through one listener', async () => {
    const first = vi.fn();
    const second = vi.fn();
    await getFFmpeg(first, 10);
    const ffmpeg = await getFFmpeg(second, 10);
    first.mockClear();
    fake.log('time=00:00:05.00');
    expect(fake.logHandlers).toHaveLength(1);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);

    await runCommand(ffmpeg, []);
    fake.log('time=00:00:06.00');
    expect(second).toHaveBeenCalledTimes(1);
  });
});

describe('running commands', () => {
  it('passes the arguments on without a timeout', async () => {
    await runCommand(await getFFmpeg(), ['-i', 'a.mp4', 'b.mp4']);
    expect(fake.exec).toHaveBeenCalledWith(['-i', 'a.mp4', 'b.mp4'], -1, {
      signal: expect.any(AbortSignal),
    });
  });

  it('rejects when FFmpeg exits with an error code', async () => {
    fake.exec.mockResolvedValue(1);
    await expect(runCommand(await getFFmpeg(), [])).rejects.toMatchObject({
      code: 'commandFailed',
      message: 'FFmpeg exit code 1',
    });
  });

  it('passes on engine errors', async () => {
    fake.exec.mockRejectedValue(new Error('bad filter'));
    await expect(runCommand(await getFFmpeg(), [])).rejects.toThrow(
      'bad filter'
    );
  });

  it('cancel aborts the running command and discards the instance', async () => {
    const ffmpeg = await getFFmpeg();
    fake.hold();
    const isCancelled = trackCancel();
    const running = runCommand(ffmpeg, ['-i', 'a.mp4', 'b.mp4']);
    expect(isCancelled()).toBe(false);
    cancelFFmpeg();
    await expect(running).rejects.toMatchObject({ code: 'cancelled' });
    expect(isCancelled()).toBe(true);
    // Work that starts later is not affected
    expect(trackCancel()()).toBe(false);
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    expect(isFFmpegLoaded()).toBe(false);
  });

  it('discards the instance even when terminating it throws', async () => {
    fake.terminate.mockImplementation(() => {
      throw new Error('already gone');
    });
    await getFFmpeg();
    cancelFFmpeg();
    expect(isFFmpegLoaded()).toBe(false);
    await getFFmpeg();
    cleanupFFmpeg();
    expect(isFFmpegLoaded()).toBe(false);
    expect(fake.terminate).toHaveBeenCalledTimes(2);
  });

  it('cancel without a running engine only records the request', () => {
    const isCancelled = trackCancel();
    cancelFFmpeg();
    expect(isCancelled()).toBe(true);
    expect(fake.terminate).not.toHaveBeenCalled();
  });
});
