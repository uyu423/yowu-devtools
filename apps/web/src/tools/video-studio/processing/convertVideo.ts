import type { FFmpeg } from '@ffmpeg/ffmpeg';
import {
  cleanupFFmpeg,
  getFFmpeg,
  runCommand,
  trackCancel,
} from './ffmpeg';
import { VideoError, type OnVideoProgress, type VideoResult } from './types';

interface Conversion {
  /** Name of the created file in the file system of FFmpeg */
  outputName: string;
  mimeType: string;
  getArgs: (inputName: string) => string[];
  /** Length of the created video, for the progress */
  outputSeconds?: number;
}

const INPUT_EXTENSIONS: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/ogg': '.ogv',
  'video/quicktime': '.mov',
  'video/x-msvideo': '.avi',
  'video/x-matroska': '.mkv',
};

function toVideoError(error: unknown): VideoError {
  if (error instanceof VideoError) return error;
  const { name, message } =
    error instanceof Error ? error : { name: '', message: String(error) };
  // The engine has no codes for its own crashes
  const isCrash = name === 'RuntimeError' || /memory|RuntimeError/.test(message);
  return new VideoError(isCrash ? 'outOfMemory' : 'commandFailed', message, error);
}

const deleteFile = (ffmpeg: FFmpeg, name: string) =>
  ffmpeg.deleteFile(name).catch(() => {
    // It has not been written
  });

async function readOutput(ffmpeg: FFmpeg, { outputName, mimeType }: Conversion) {
  let data: Uint8Array | string;
  try {
    data = await ffmpeg.readFile(outputName);
  } catch (error) {
    throw new VideoError('noOutput', String(error), error);
  }
  const blob = new Blob([data as BlobPart], { type: mimeType });
  if (blob.size === 0) throw new VideoError('noOutput');
  return blob;
}

/** Runs FFmpeg on a file in the browser. Never throws: see `VideoResult`. */
export async function convertVideo(
  file: File,
  conversion: Conversion,
  onProgress?: OnVideoProgress
): Promise<VideoResult> {
  const isCancelled = trackCancel();
  const stopIfCancelled = () => {
    if (isCancelled()) throw new VideoError('cancelled');
  };
  const inputName = `input${INPUT_EXTENSIONS[file.type] ?? '.mp4'}`;
  let ffmpeg: FFmpeg | null = null;

  try {
    ffmpeg = await getFFmpeg(onProgress, conversion.outputSeconds);
    onProgress?.({ stage: 'preparing', progress: 0 });
    await ffmpeg.writeFile(inputName, new Uint8Array(await file.arrayBuffer()));
    stopIfCancelled();

    onProgress?.({ stage: 'processing', progress: 0 });
    await runCommand(ffmpeg, conversion.getArgs(inputName));

    onProgress?.({ stage: 'finalizing', progress: 90 });
    const blob = await readOutput(ffmpeg, conversion);
    await deleteFile(ffmpeg, inputName);
    await deleteFile(ffmpeg, conversion.outputName);
    stopIfCancelled();

    onProgress?.({ stage: 'complete', progress: 100 });
    return { success: true, blob };
  } catch (error) {
    const { code, message } = isCancelled()
      ? new VideoError('cancelled')
      : toVideoError(error);
    if (code === 'outOfMemory' || code === 'commandFailed') {
      // The memory of the engine may be damaged
      cleanupFFmpeg();
    } else if (code === 'noOutput' && ffmpeg) {
      await deleteFile(ffmpeg, inputName);
      await deleteFile(ffmpeg, conversion.outputName);
    }
    if (code !== 'cancelled') console.error('Video processing failed:', error);
    return { success: false, code, detail: message };
  }
}
