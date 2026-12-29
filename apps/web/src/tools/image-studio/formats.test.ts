import { describe, expect, it, vi } from 'vitest';
import { buildOutputFileName, detectExportFormats, getMimeType } from './formats';

describe('buildOutputFileName', () => {
  it.each([
    ['여행.v2.png', '_small', 'jpeg', '여행.v2_small.jpg'],
    ['photo', '_small', 'webp', 'photo_small.webp'],
    ['.png', '_small', 'png', 'image_small.png'],
    ['photo.jpeg', '', 'png', 'photo_edited.png'],
  ] as const)('names %s with "%s" as %s', (name, suffix, format, expected) => {
    expect(buildOutputFileName(name, suffix, format)).toBe(expected);
  });
});

it('knows the type of each format', () => {
  expect(getMimeType('png')).toBe('image/png');
  expect(getMimeType('jpeg')).toBe('image/jpeg');
  expect(getMimeType('webp')).toBe('image/webp');
});

describe('detectExportFormats', () => {
  it.each([
    ['writes WebP', 'image/webp', ['png', 'jpeg', 'webp']],
    ['answers with a PNG', 'image/png', ['png', 'jpeg']],
  ])('of a browser that %s', (_label, type, formats) => {
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      `data:${type};base64,`
    );
    expect(detectExportFormats()).toEqual(formats);
  });
});
