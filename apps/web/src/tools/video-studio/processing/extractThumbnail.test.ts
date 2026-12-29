import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createVideoFile, fakeFFmpeg as fake } from '@/test/fakeFFmpeg';
import { extractThumbnail } from './extractThumbnail';
import { cleanupFFmpeg } from './ffmpeg';

vi.mock('@ffmpeg/ffmpeg', () => import('@/test/fakeFFmpeg'));
vi.mock('@ffmpeg/util', () => import('@/test/fakeFFmpeg'));

beforeEach(fake.reset);
afterEach(cleanupFFmpeg);

describe('extractThumbnail', () => {
  it.each([
    ['png', '-y thumbnail.png'],
    ['jpeg', '-huffman default -f image2 -y thumbnail.jpg'],
    [
      'webp',
      '-c:v libwebp -lossless 0 -compression_level 4 -y thumbnail.webp',
    ],
  ] as const)('saves one %s frame at the chosen time', async (format, tail) => {
    await extractThumbnail(createVideoFile(), { time: 2.5, format });
    expect(fake.command()).toBe(
      `-ss 2.5 -i input.mp4 -vframes 1 -q:v 2 ${tail}`
    );
  });

  it('treats a negative time as the start of the video', async () => {
    await extractThumbnail(createVideoFile(), { time: -3, format: 'png' });
    expect(fake.command()).toMatch(/^-ss 0 -i /);
  });

  it('returns the image and removes the working files', async () => {
    const onProgress = vi.fn();
    const result = await extractThumbnail(
      createVideoFile(),
      { time: 0, format: 'jpeg' },
      onProgress
    );
    expect(result).toMatchObject({
      success: true,
      blob: { size: 3, type: 'image/jpeg' },
    });
    expect(fake.readFile).toHaveBeenCalledWith('thumbnail.jpg');
    expect(fake.deleteFile.mock.calls).toEqual([
      ['input.mp4'],
      ['thumbnail.jpg'],
    ]);
    expect(onProgress).toHaveBeenLastCalledWith({
      stage: 'complete',
      progress: 100,
    });
  });
});
