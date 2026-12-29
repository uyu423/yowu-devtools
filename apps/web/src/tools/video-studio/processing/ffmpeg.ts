import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import { VideoError, type OnVideoProgress } from './types';

/*
 * One FFmpeg engine for the page. It is loaded with the first video that is
 * processed and used again until it is cancelled or damaged.
 */

/** Own files in public/ffmpeg/, so that no video tool loads code from others */
const FFMPEG_BASE_URL = '/ffmpeg';

let engine: FFmpeg | null = null;
/** Resolves when `engine` can be used */
let loading: Promise<FFmpeg> | null = null;
let isLoaded = false;
let cancelCount = 0;
let runningCommand: AbortController | null = null;

/** The engine has one listener, which passes its log to the command that runs. */
let onLog: ((message: string) => void) | null = null;

/** Seconds of the output that FFmpeg has written, from a line of its log */
function readLoggedTime(message: string): number | null {
  const match = /time=(?:(?:(\d+):)?(\d+):)?(\d+\.\d+)/.exec(message);
  if (!match) return null;
  const [hours = 0, minutes = 0, seconds] = match
    .slice(1)
    .map((part) => (part === undefined ? undefined : Number(part)));
  return hours * 3600 + minutes * 60 + seconds!;
}

async function load(onProgress?: OnVideoProgress): Promise<FFmpeg> {
  const report = (progress: number) =>
    onProgress?.({ stage: 'loading-engine', progress });
  const ffmpeg = new FFmpeg();
  engine = ffmpeg;
  try {
    ffmpeg.on('log', ({ message }) => onLog?.(message));
    report(10);
    const [coreURL, wasmURL] = await Promise.all([
      toBlobURL(`${FFMPEG_BASE_URL}/ffmpeg-core.js`, 'text/javascript'),
      toBlobURL(`${FFMPEG_BASE_URL}/ffmpeg-core.wasm`, 'application/wasm'),
    ]);
    // Cancelled meanwhile; a second attempt may already have its own engine
    if (engine !== ffmpeg) throw new VideoError('cancelled');
    report(80);
    await ffmpeg.load({ coreURL, wasmURL });
    if (engine !== ffmpeg) throw new VideoError('cancelled');
    report(100);
    isLoaded = true;
    return ffmpeg;
  } catch (error) {
    if (engine !== ffmpeg) throw new VideoError('cancelled', undefined, error);
    engine = null;
    loading = null;
    throw new VideoError(
      'engineNotLoaded',
      error instanceof Error ? error.message : String(error),
      error
    );
  }
}

/** Reports the progress of the next command to `onProgress`, if it is given. */
export async function getFFmpeg(
  onProgress?: OnVideoProgress,
  outputSeconds = 0
): Promise<FFmpeg> {
  loading ??= load(onProgress);
  const ffmpeg = await loading;
  if (onProgress && outputSeconds > 0) {
    onLog = (message) => {
      const done = readLoggedTime(message);
      if (done === null) return;
      onProgress({
        stage: 'processing',
        // 100% only when the file has been written
        progress: Math.min(99, Math.round((done / outputSeconds) * 100)),
        time: { done, total: outputSeconds },
      });
    };
  }
  return ffmpeg;
}

export const isFFmpegLoaded = () => isLoaded;

/** Frees the memory of the engine. The next video loads a new one. */
export function cleanupFFmpeg() {
  const ffmpeg = engine;
  engine = null;
  loading = null;
  isLoaded = false;
  try {
    ffmpeg?.terminate();
  } catch {
    // It has already stopped
  }
}

/** Returns whether the work that starts now has been cancelled since then. */
export function trackCancel() {
  const countAtStart = cancelCount;
  return () => cancelCount !== countAtStart;
}

/** Stops the running work. FFmpeg cannot be interrupted, so the engine goes. */
export function cancelFFmpeg() {
  cancelCount += 1;
  runningCommand?.abort();
  cleanupFFmpeg();
}

/** Runs a command. Throws unless FFmpeg reports success. */
export async function runCommand(ffmpeg: FFmpeg, args: string[]) {
  const isCancelled = trackCancel();
  const command = new AbortController();
  runningCommand = command;
  let exitCode: number;
  try {
    exitCode = await ffmpeg.exec(args, -1, { signal: command.signal });
  } catch (error) {
    if (isCancelled()) throw new VideoError('cancelled', undefined, error);
    throw error;
  } finally {
    // After a cancel, the next command may run already
    if (runningCommand === command) {
      runningCommand = null;
      onLog = null;
    }
  }
  if (isCancelled()) throw new VideoError('cancelled');
  if (exitCode !== 0) {
    throw new VideoError('commandFailed', `FFmpeg exit code ${exitCode}`);
  }
}
