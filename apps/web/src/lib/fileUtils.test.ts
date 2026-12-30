import { describe, expect, it } from 'vitest';
import { getMimeType } from './fileUtils';

describe('getMimeType', () => {
  it.each([
    ['json', 'application/json'],
    ['YML', 'application/x-yaml'],
    ['js', 'application/javascript'],
    ['diff', 'text/plain'],
    ['unknown', 'text/plain'],
  ])('%s -> %s', (extension, expected) => {
    expect(getMimeType(extension)).toBe(expected);
  });
});
