import { FORMATS } from '../formats';
import type { ThumbnailFormat } from '../types';
import { convertVideo } from './convertVideo';
import type { OnVideoProgress, ThumbnailConfig, VideoResult } from './types';

const FORMAT_ARGS: Record<ThumbnailFormat, string[]> = {
  png: [],
  // This build of FFmpeg hangs or crashes when it computes optimal tables
  jpeg: ['-huffman', 'default', '-f', 'image2'],
  webp: ['-c:v', 'libwebp', '-lossless', '0', '-compression_level', '4'],
};

/** Saves one picture of a video. */
export function extractThumbnail(
  file: File,
  { time, format }: ThumbnailConfig,
  onProgress?: OnVideoProgress
): Promise<VideoResult> {
  const { extension, mimeType } = FORMATS[format];
  const outputName = `thumbnail${extension}`;
  return convertVideo(
    file,
    {
      outputName,
      mimeType,
      getArgs: (inputName) => [
        // Before the input: FFmpeg then jumps to the time instead of decoding
        // everything before it, which takes too much memory for a large video
        '-ss', String(Math.max(0, time)),
        '-i', inputName,
        '-vframes', '1',
        '-q:v', '2',
        ...FORMAT_ARGS[format],
        '-y', outputName,
      ],
    },
    onProgress
  );
}
