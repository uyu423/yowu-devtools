import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cancel,
  cleanupFFmpeg,
  deleteFile,
  exec,
  getFFmpeg,
  getFileExtension,
  getMimeType,
  isFFmpegLoaded,
  readFile,
  resetCancelledState,
  uint8ArrayToBlob,
  wasCancelled,
} from './ffmpeg';
import type { VideoProcessingProgress } from './types';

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

const log = (message: string) =>
  fake.logHandlers.forEach((handler) => handler({ message }));

beforeEach(() => {
  fake.reset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  cleanupFFmpeg();
  resetCancelledState();
});

describe('loading the engine', () => {
  it('loads the locally hosted core and reports rising progress', async () => {
    const progress: VideoProcessingProgress[] = [];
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
    expect(new Set(progress.map((p) => p.stage))).toEqual(new Set(['loading-engine']));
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

    log('time=00:00:05.00');
    expect(onProgress).toHaveBeenCalledWith(expect.objectContaining({ progress: 50 }));
  });

  it('fails every waiting caller when the load fails', async () => {
    fake.load.mockRejectedValue(new Error('no wasm'));
    const results = await Promise.allSettled([getFFmpeg(), getFFmpeg()]);
    expect(results.map((r) => r.status === 'rejected' && r.reason.message)).toEqual([
      'Failed to load FFmpeg: no wasm',
      'FFmpeg loading failed',
    ]);
    expect(isFFmpegLoaded()).toBe(false);
  });

  it('can load again after a failure', async () => {
    fake.toBlobURL.mockRejectedValueOnce('offline');
    await expect(getFFmpeg()).rejects.toThrow('Failed to load FFmpeg: Unknown error');
    await getFFmpeg();
    expect(isFFmpegLoaded()).toBe(true);
  });
});

describe('progress from FFmpeg log lines', () => {
  it.each([
    ['frame=1 time=00:00:05.00 bitrate=1k', 20, 25, '0:05 / 0:20'],
    ['time=01:01:01.00 speed=2x', 7322, 50, '1:01:01 / 2:02:02'],
    ['time=1:30.00', 120, 75, '1:30 / 2:00'],
    ['time=3.00', 12, 25, '0:03 / 0:12'],
  ])('reads %j of %d seconds as %d%%', async (line, duration, percent, text) => {
    const onProgress = vi.fn();
    await getFFmpeg(onProgress, duration);
    onProgress.mockClear();
    log(line);
    expect(onProgress.mock.calls).toEqual([
      [{ stage: 'processing', progress: percent, message: `Processing: ${text}` }],
    ]);
  });

  it('stays below 100% until the output is finished', async () => {
    const onProgress = vi.fn();
    await getFFmpeg(onProgress, 10);
    log('time=00:00:10.40');
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ progress: 99 }));
  });

  it('ignores lines without a time', async () => {
    const onProgress = vi.fn();
    await getFFmpeg(onProgress, 10);
    onProgress.mockClear();
    log('Stream mapping:');
    log('frame=0 time=N/A bitrate=N/A');
    expect(onProgress).not.toHaveBeenCalled();
  });

  it('measures against the new duration when the instance is reused', async () => {
    await getFFmpeg();
    const onProgress = vi.fn();
    await getFFmpeg(onProgress, 40);
    log('time=00:00:10.00');
    expect(onProgress).toHaveBeenCalledWith(
      expect.objectContaining({ progress: 25, message: 'Processing: 0:10 / 0:40' })
    );
  });
});

it('reports only to the latest caller, through one listener', async () => {
  const first = vi.fn();
  const second = vi.fn();
  await getFFmpeg(first, 10);
  const ffmpeg = await getFFmpeg(second, 10);
  first.mockClear();
  log('time=00:00:05.00');
  expect(fake.logHandlers).toHaveLength(1);
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledTimes(1);

  await exec(ffmpeg, []);
  log('time=00:00:06.00');
  expect(second).toHaveBeenCalledTimes(1);
});

describe('running commands', () => {
  it('passes the arguments on without a timeout', async () => {
    const ffmpeg = await getFFmpeg();
    await expect(exec(ffmpeg, ['-i', 'a.mp4', 'b.mp4'])).resolves.toBe(0);
    expect(fake.exec).toHaveBeenCalledWith(['-i', 'a.mp4', 'b.mp4'], -1, {
      signal: expect.any(AbortSignal),
    });
  });

  it('rejects when FFmpeg exits with an error code', async () => {
    fake.exec.mockResolvedValue(1);
    await expect(exec(await getFFmpeg(), [])).rejects.toThrow(
      'FFmpeg command failed with exit code 1'
    );
  });

  it('passes on engine errors, but reports an abort as a cancellation', async () => {
    const ffmpeg = await getFFmpeg();
    fake.exec.mockRejectedValueOnce(new Error('bad filter'));
    await expect(exec(ffmpeg, [])).rejects.toThrow('bad filter');
    const abort = Object.assign(new Error('stop'), { name: 'AbortError' });
    fake.exec.mockRejectedValueOnce(abort);
    await expect(exec(ffmpeg, [])).rejects.toThrow('Operation cancelled');
  });

  it('cancel aborts the running command and discards the instance', async () => {
    const ffmpeg = await getFFmpeg();
    fake.exec.mockImplementation(
      (_args, _timeout, { signal }: { signal: AbortSignal }) =>
        new Promise((_, reject) =>
          signal.addEventListener('abort', () => reject(new Error('terminated')))
        )
    );
    const running = exec(ffmpeg, ['-i', 'a.mp4', 'b.mp4']);
    cancel();
    await expect(running).rejects.toThrow('Operation cancelled');
    expect(wasCancelled()).toBe(true);
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    expect(isFFmpegLoaded()).toBe(false);

    resetCancelledState();
    expect(wasCancelled()).toBe(false);
  });

  it('discards the instance even when terminating it throws', async () => {
    fake.terminate.mockImplementation(() => {
      throw new Error('already gone');
    });
    await getFFmpeg();
    cancel();
    expect(isFFmpegLoaded()).toBe(false);
    await getFFmpeg();
    cleanupFFmpeg();
    expect(isFFmpegLoaded()).toBe(false);
    expect(fake.terminate).toHaveBeenCalledTimes(2);
  });

  it('cancel without a running engine only records the request', () => {
    cancel();
    expect(wasCancelled()).toBe(true);
    expect(fake.terminate).not.toHaveBeenCalled();
  });
});

describe('files', () => {
  it('returns bytes even when the engine returns text', async () => {
    const ffmpeg = await getFFmpeg();
    fake.readFile.mockResolvedValue('é');
    expect(Array.from(await readFile(ffmpeg, 'log.txt'))).toEqual([0xc3, 0xa9]);
  });

  it('ignores a missing file on delete', async () => {
    fake.deleteFile.mockRejectedValue(new Error('ENOENT'));
    await expect(deleteFile(await getFFmpeg(), 'gone.mp4')).resolves.toBeUndefined();
    expect(fake.deleteFile).toHaveBeenCalledWith('gone.mp4');
  });

  it('wraps only the visible part of a byte view in a typed blob', async () => {
    const view = new Uint8Array([9, 104, 105, 9]).subarray(1, 3);
    const blob = uint8ArrayToBlob(view, 'video/mp4');
    expect(blob.type).toBe('video/mp4');
    const text = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsText(blob);
    });
    expect(text).toBe('hi');
  });

  it('falls back to a generic type and no extension for unknown formats', () => {
    expect(getMimeType('mkv')).toBe('application/octet-stream');
    expect(getFileExtension('mkv')).toBe('');
  });
});
