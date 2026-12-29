import type { VideoPipelineConfig } from './types';

export interface TimeRange {
  start: number;
  end: number;
}

/** The settings that change the length of the video */
export type TimeConfig = Pick<VideoPipelineConfig, 'trim' | 'cut'>;

/** The part of the input that trimming keeps */
export const getTrimmedRange = (
  { trim }: TimeConfig,
  videoDuration: number
): TimeRange =>
  trim.enabled && trim.end > trim.start
    ? { start: trim.start, end: trim.end }
    : { start: 0, end: videoDuration };

/**
 * The parts to remove, in order and without overlaps. Times count from the start
 * of the trimmed video, like the timestamps that the filters of FFmpeg see.
 */
export function getRemovedRanges(
  { cut }: TimeConfig,
  trimmed: TimeRange
): TimeRange[] {
  if (!cut.enabled) return [];
  const ranges = cut.segments
    .map(({ start, end }) => ({
      start: Math.max(start, trimmed.start) - trimmed.start,
      end: Math.min(end, trimmed.end) - trimmed.start,
    }))
    .filter(({ start, end }) => end > start)
    .sort((a, b) => a.start - b.start);

  const merged: TimeRange[] = [];
  for (const range of ranges) {
    const last = merged.at(-1);
    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      merged.push(range);
    }
  }
  return merged;
}

/** Length of the exported video in seconds, after trimming and removing */
export function getOutputDuration(config: TimeConfig, videoDuration: number) {
  const trimmed = getTrimmedRange(config, videoDuration);
  return getRemovedRanges(config, trimmed).reduce(
    (duration, { start, end }) => duration - (end - start),
    trimmed.end - trimmed.start
  );
}
