import { describe, expect, it } from 'vitest';
import {
  EXPORT_FORMAT_OPTIONS,
  formatTime,
  parseTime,
  THUMBNAIL_FORMAT_OPTIONS,
} from './constants';
import { getFileExtension, getMimeType } from './processing';

describe('formatTime', () => {
  it.each([
    [0, '0:00.00'],
    [5.5, '0:05.50'],
    [59.75, '0:59.75'],
    [60, '1:00.00'],
    [754.25, '12:34.25'],
    [3600, '1:00:00.00'],
    [3661.5, '1:01:01.50'],
    [36000, '10:00:00.00'],
    // 2.3 * 100 is 229.99999999999997
    [2.3, '0:02.30'],
    [4.35, '0:04.35'],
    [64.1, '1:04.10'],
    [59.999, '0:59.99'],
  ])('formats %d seconds as %s', (seconds, text) => {
    expect(formatTime(seconds)).toBe(text);
  });
});

describe('parseTime', () => {
  it.each([
    ['7', 7],
    ['7.25', 7.25],
    ['1:30', 90],
    ['12:34.5', 754.5],
    ['1:01:01.5', 3661.5],
    ['2:00:00', 7200],
    [':45', 45],
    ['3:', 180],
    ['.5', 0.5],
    ['', 0],
  ])('reads %j as %d seconds', (text, seconds) => {
    expect(parseTime(text)).toBeCloseTo(seconds, 6);
  });

  it.each(['abc', '1:xx', '1:2:3:4', '-5', '1,5', '.'])('does not read %j', (text) => {
    expect(parseTime(text)).toBeNaN();
  });

  it.each([0, 12.5, 61.25, 3725.75])(
    'reads back what formatTime prints for %d',
    (seconds) => {
      expect(parseTime(formatTime(seconds))).toBeCloseTo(seconds, 6);
    }
  );
});

it('offers only formats whose extension and MIME type match the encoder output', () => {
  for (const option of [...EXPORT_FORMAT_OPTIONS, ...THUMBNAIL_FORMAT_OPTIONS]) {
    expect(getFileExtension(option.value)).toBe(option.extension);
    expect(getMimeType(option.value)).toBe(option.mimeType);
  }
});
