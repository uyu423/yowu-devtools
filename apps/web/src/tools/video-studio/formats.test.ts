import { expect, it } from 'vitest';
import {
  buildOutputFileName,
  buildThumbnailFileName,
  FORMATS,
} from './formats';

it('has the extension and the MIME type of every format', () => {
  expect(
    Object.entries(FORMATS).map(([format, { extension, mimeType }]) => [
      format,
      extension,
      mimeType,
    ])
  ).toEqual([
    ['mp4', '.mp4', 'video/mp4'],
    ['webm', '.webm', 'video/webm'],
    ['png', '.png', 'image/png'],
    ['jpeg', '.jpg', 'image/jpeg'],
    ['webp', '.webp', 'image/webp'],
  ]);
});

it.each([
  ['my.holiday.mov', '_small', 'mp4', 'my.holiday_small.mp4'],
  ['raw', '_small', 'webm', 'raw_small.webm'],
  ['my.holiday.mov', '', 'mp4', 'my.holiday_edited.mp4'],
  ['.mov', '', 'mp4', 'video_edited.mp4'],
] as const)('names the export of %s with "%s"', (name, suffix, format, result) => {
  expect(buildOutputFileName(name, suffix, format)).toBe(result);
});

it.each([
  ['holiday.mov', 15.9, 'png', 'holiday_thumbnail_15s.png'],
  ['raw', 0, 'jpeg', 'raw_thumbnail_0s.jpg'],
] as const)('names the thumbnail of %s at %d', (name, time, format, result) => {
  expect(buildThumbnailFileName(name, time, format)).toBe(result);
});
