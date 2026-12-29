import { toEven } from '../constants';
import { FORMATS } from '../formats';
import type { ExportFormat, QualityPreset, ResizeMode } from '../types';
import { convertVideo } from './convertVideo';
import {
  getOutputDuration,
  getRemovedRanges,
  getTrimmedRange,
  type TimeRange,
} from './timeline';
import type { OnVideoProgress, VideoPipelineConfig, VideoResult } from './types';

/** A lower CRF gives a better picture and a larger file */
const QUALITY: Record<QualityPreset, { crf: string; preset: string }> = {
  fast: { crf: '28', preset: 'veryfast' },
  balanced: { crf: '23', preset: 'medium' },
  high: { crf: '18', preset: 'slow' },
};

const CODEC_ARGS: Record<ExportFormat, (quality: QualityPreset) => string[]> = {
  mp4: (quality) => [
    '-c:v', 'libx264',
    '-preset', QUALITY[quality].preset,
    '-crf', QUALITY[quality].crf,
    '-c:a', 'aac',
    '-b:a', '128k',
  ],
  // VP8 and Vorbis: builds of ffmpeg.wasm often lack VP9 and Opus
  webm: (quality) => [
    '-c:v', 'libvpx',
    '-crf', QUALITY[quality].crf,
    // VP8 needs a bitrate next to CRF
    '-b:v', '1M',
    '-c:a', 'libvorbis',
    '-b:a', '128k',
  ],
};

/**
 * Filters that remove ranges from picture and sound. Both use the same
 * expressions, so they stay in sync and the frame rate may vary.
 */
function buildCutFilters(removed: TimeRange[]) {
  const isRemoved = removed
    .map(({ start, end }) => `gte(t,${start})*lt(t,${end})`)
    .join('+');
  const removedBefore = removed
    .map(({ start, end }) => `gte(T,${end})*${end - start}`)
    .join('+');
  const kept = `not(${isRemoved})`;
  const time = `PTS-(${removedBefore})/TB`;
  return {
    video: `select='${kept}',setpts='${time}'`,
    // Sound is selected in blocks; small ones make the cut accurate to about 3 ms
    audio: `asetnsamples=n=128:p=0,aselect='${kept}',asetpts='${time}'`,
  };
}

const RESIZE_FILTERS: Record<ResizeMode, (width: number, height: number) => string> = {
  contain: (width, height) =>
    `scale='min(${width},iw)':'min(${height},ih)':force_original_aspect_ratio=decrease,` +
    `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2`,
  cover: (width, height) =>
    `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`,
  // scale alone changes the shape of the pixels, so that players keep the old
  // ratio; setsar makes them square
  stretch: (width, height) => `scale=${width}:${height},setsar=1`,
};

function buildVideoFilters(config: VideoPipelineConfig, removed: TimeRange[]) {
  const { crop, resize, source } = config;
  const filters: string[] = [];
  // First, so that the other filters skip the dropped frames
  if (removed.length > 0) filters.push(buildCutFilters(removed).video);
  if (crop.enabled && crop.area) {
    const { x, y, width, height } = crop.area;
    filters.push(`crop=${width}:${height}:${x}:${y}`);
  }
  if (resize.enabled) {
    filters.push(
      RESIZE_FILTERS[resize.mode](toEven(resize.width), toEven(resize.height))
    );
  } else if (config.export.format === 'mp4' && !crop.enabled && source) {
    // H.264 needs even sizes. The crop filter rounds down by itself; without
    // it, drop the odd line here.
    const width = Math.floor(source.width / 2) * 2;
    const height = Math.floor(source.height / 2) * 2;
    if (width !== source.width || height !== source.height) {
      filters.push(`crop=${width}:${height}:0:0`);
    }
  }
  return filters;
}

function buildArgs(
  inputName: string,
  outputName: string,
  config: VideoPipelineConfig
) {
  const { trim, export: output } = config;
  const removed = getRemovedRanges(config, getTrimmedRange(config, Infinity));
  const filters = buildVideoFilters(config, removed);
  return [
    ...(trim.enabled && (trim.start > 0 || trim.end > 0)
      ? ['-ss', String(trim.start), '-to', String(trim.end)]
      : []),
    '-i', inputName,
    // FFmpeg ignores it when the video has no sound
    ...(removed.length > 0 ? ['-af', buildCutFilters(removed).audio] : []),
    ...(filters.length > 0 ? ['-vf', filters.join(',')] : []),
    ...CODEC_ARGS[output.format](output.qualityPreset),
    '-y', outputName,
  ];
}

/** Applies all enabled steps with one FFmpeg command. */
export function exportVideo(
  file: File,
  config: VideoPipelineConfig,
  onProgress?: OnVideoProgress,
  videoDuration = 0
): Promise<VideoResult> {
  const { extension, mimeType } = FORMATS[config.export.format];
  const outputName = `output${extension}`;
  return convertVideo(
    file,
    {
      outputName,
      mimeType,
      outputSeconds: getOutputDuration(config, videoDuration),
      getArgs: (inputName) => buildArgs(inputName, outputName, config),
    },
    onProgress
  );
}
