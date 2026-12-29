import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CropArea, Orientation } from '../types';
import { processImage, type ImagePipelineConfig } from './processImage';
import type { ResizeConfig } from './resizeImage';

type Rect = [x: number, y: number, width: number, height: number];
interface Draw {
  source: { width: number; height: number };
  from: Rect;
  to: Rect;
  /** Canvas transform [a, b, c, d, e, f] at the time of the call */
  matrix: number[];
  smoothing: string;
}

const draws = new WeakMap<object, Draw[]>();

/** Records drawImage calls in one normal form and tracks the transform. */
class FakeContext {
  imageSmoothingEnabled = true;
  imageSmoothingQuality = 'low';
  private matrix = [1, 0, 0, 1, 0, 0];
  private calls: Draw[];

  constructor(calls: Draw[]) {
    this.calls = calls;
  }
  private multiply(a: number, b: number, c: number, d: number, e: number, f: number) {
    const [A, B, C, D, E, F] = this.matrix;
    this.matrix = [
      A * a + C * b,
      B * a + D * b,
      A * c + C * d,
      B * c + D * d,
      A * e + C * f + E,
      B * e + D * f + F,
    ];
  }
  translate(x: number, y: number) {
    this.multiply(1, 0, 0, 1, x, y);
  }
  scale(x: number, y: number) {
    this.multiply(x, 0, 0, y, 0, 0);
  }
  rotate(angle: number) {
    this.multiply(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0);
  }
  drawImage(source: Draw['source'], ...args: number[]) {
    const whole: Rect = [0, 0, source.width, source.height];
    const [from, to] =
      args.length === 8
        ? [args.slice(0, 4) as Rect, args.slice(4) as Rect]
        : [whole, [args[0], args[1], source.width, source.height] as Rect];
    this.calls.push({
      source,
      from,
      to,
      matrix: this.matrix,
      smoothing: this.imageSmoothingEnabled ? this.imageSmoothingQuality : 'off',
    });
  }
}

/** Where a point of the source image ends up on the output canvas */
function project({ from, to, matrix }: Draw, x: number, y: number) {
  const px = to[0] + ((x - from[0]) * to[2]) / from[2];
  const py = to[1] + ((y - from[1]) * to[3]) / from[3];
  const [a, b, c, d, e, f] = matrix;
  // `+ 0` turns -0 into 0
  return [Math.round(a * px + c * py + e) + 0, Math.round(b * px + d * py + f) + 0];
}

let toBlob: ReturnType<typeof vi.fn<HTMLCanvasElement['toBlob']>>;
let imageSize: [width: number, height: number];

beforeEach(() => {
  imageSize = [400, 200];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement
  ) {
    const calls = draws.get(this) ?? [];
    draws.set(this, calls);
    return new FakeContext(calls) as unknown as null;
  });
  toBlob = vi.fn<HTMLCanvasElement['toBlob']>((callback, type) =>
    callback(new Blob(['12345'], { type }))
  );
  HTMLCanvasElement.prototype.toBlob = function (...args) {
    toBlob.apply(this, args);
  };
  vi.stubGlobal(
    'Image',
    class {
      onload?: () => void;
      onerror?: () => void;
      width = imageSize[0];
      height = imageSize[1];
      set src(url: string) {
        queueMicrotask(() => (url === 'blob:broken' ? this.onerror?.() : this.onload?.()));
      }
    }
  );
});

const config = (changes: Partial<ImagePipelineConfig> = {}): ImagePipelineConfig => ({
  crop: null,
  rotate: null,
  resize: null,
  export: { format: 'png', quality: 80 },
  ...changes,
});
const sizeOf = ({ width, height }: { width: number; height: number }) => [width, height];

/**
 * Drawings from the exported canvas back to the one with the loaded image, and the size
 * of the result.
 */
async function run(changes: Partial<ImagePipelineConfig>, size = imageSize) {
  imageSize = size;
  const result = await processImage('blob:image', config(changes));
  expect(result.success).toBe(true);
  const canvas = toBlob.mock.contexts.at(-1) as HTMLCanvasElement;
  const steps: Draw[] = [];
  for (let source: object | undefined = canvas; source; source = steps.at(-1)?.source) {
    const [draw] = draws.get(source) ?? [];
    if (!draw) break;
    steps.push(draw);
  }
  return { size: sizeOf(canvas), steps };
}

describe('crop', () => {
  const crop = (area: CropArea) => run({ crop: area });

  it('copies the selected region at its original scale', async () => {
    const { size, steps } = await crop({ x: 50, y: 20, width: 120, height: 80 });
    expect(size).toEqual([120, 80]);
    expect(steps[0]).toMatchObject({ from: [50, 20, 120, 80], to: [0, 0, 120, 80] });
  });

  it.each([
    ['cuts what lies right of and below the image', [350, 150, 100, 100], [350, 150, 50, 50]],
    ['cuts what lies left of and above the image', [-10, -20, 100, 100], [0, 0, 90, 80]],
    ['keeps one pixel of a region beyond the image', [500, 300, 50, 50], [399, 199, 1, 1]],
    ['keeps one pixel of a region before the image', [-80, 0, 50, 50], [0, 0, 1, 50]],
    ['rounds to whole pixels and keeps at least one', [1.4, 2.6, 0.2, 10.5], [1, 3, 1, 11]],
  ])('%s', async (_label, [x, y, width, height], from) => {
    const { size, steps } = await crop({ x, y, width, height });
    expect(steps[0].from).toEqual(from);
    expect(size).toEqual(from.slice(2));
  });

  it('does not copy the image when everything is selected', async () => {
    const { size, steps } = await crop({ x: 0, y: 0, width: 400, height: 200 });
    expect(size).toEqual([400, 200]);
    expect(steps).toHaveLength(1);
  });
});

describe('resize', () => {
  const resize = (settings: ResizeConfig, size: [number, number] = [400, 200]) =>
    run({ resize: settings }, size);

  it.each([
    ['a wide image between bars above and below', [400, 200], [0, 25, 100, 50]],
    ['a tall image between bars at the sides', [200, 400], [25, 0, 50, 100]],
  ] as [string, [number, number], Rect][])('contain fits %s', async (_label, size, to) => {
    const output = await resize({ width: 100, height: 100, mode: 'contain', quality: 'high' }, size);
    expect(output.size).toEqual([100, 100]);
    expect(output.steps[0]).toMatchObject({ from: [0, 0, ...size], to });
  });

  it.each([
    ['the sides of a wide image', [400, 200], [100, 0, 200, 200]],
    ['the top and bottom of a tall image', [200, 400], [0, 100, 200, 200]],
  ] as [string, [number, number], Rect][])('cover trims %s', async (_label, size, from) => {
    const output = await resize({ width: 100, height: 100, mode: 'cover', quality: 'medium' }, size);
    expect(output.steps[0]).toMatchObject({ from, to: [0, 0, 100, 100] });
  });

  it('stretch fills the target with the whole image', async () => {
    const { steps } = await resize({ width: 30, height: 90, mode: 'stretch', quality: 'low' });
    expect(steps[0]).toMatchObject({ from: [0, 0, 400, 200], to: [0, 0, 30, 90] });
  });

  it.each(['low', 'medium', 'high'] as const)('draws with %s smoothing', async (quality) => {
    const { steps } = await resize({ width: 2, height: 2, mode: 'cover', quality });
    expect(steps[0].smoothing).toBe(quality);
  });

  it('does not copy the image when stretching to the same size', async () => {
    const { steps } = await resize({ width: 400, height: 200, mode: 'stretch', quality: 'high' });
    expect(steps).toHaveLength(1);
  });
});

describe('rotate and flip', () => {
  // Position of the source's top-left and top-right corners on the output of a 40x20 image
  it.each([
    [90, false, false, [20, 40], [20, 0], [20, 40]],
    [180, false, false, [40, 20], [40, 20], [0, 20]],
    [270, false, false, [20, 40], [0, 40], [0, 0]],
    [0, true, false, [40, 20], [40, 0], [0, 0]],
    [0, false, true, [40, 20], [0, 20], [40, 20]],
    // mirrored first, then turned clockwise
    [90, true, false, [20, 40], [20, 40], [20, 0]],
    [180, true, true, [40, 20], [0, 0], [40, 0]],
  ] as const)(
    'turns by %i° (horizontal flip: %s, vertical flip: %s)',
    async (rotation, flipHorizontal, flipVertical, size, topLeft, topRight) => {
      const orientation: Orientation = { rotation, flipHorizontal, flipVertical };
      const output = await run({ rotate: orientation }, [40, 20]);
      expect(output.size).toEqual(size);
      expect(project(output.steps[0], 0, 0)).toEqual(topLeft);
      expect(project(output.steps[0], 40, 0)).toEqual(topRight);
    }
  );

  it('does not copy the image when there is nothing to do', async () => {
    const rotate: Orientation = { rotation: 0, flipHorizontal: false, flipVertical: false };
    expect((await run({ rotate })).steps).toHaveLength(1);
  });
});

describe('processImage', () => {
  it('crops, then rotates, then resizes', async () => {
    const { size, steps } = await run({
      crop: { x: 10, y: 20, width: 300, height: 100 },
      rotate: { rotation: 90, flipHorizontal: false, flipVertical: false },
      resize: { width: 50, height: 60, mode: 'stretch', quality: 'low' },
    });
    expect(size).toEqual([50, 60]);
    const [resized, rotated, cropped, loaded] = steps;
    expect(resized.from).toEqual([0, 0, 100, 300]);
    expect(sizeOf(rotated.source)).toEqual([300, 100]);
    expect(cropped.from).toEqual([10, 20, 300, 100]);
    expect(loaded.to).toEqual([0, 0, 400, 200]);
    expect(steps).toHaveLength(4);
  });

  it('encodes the image as it is when all steps are off', async () => {
    const { size, steps } = await run({});
    expect(size).toEqual([400, 200]);
    expect(steps).toHaveLength(1);
  });

  it.each([
    ['png', 'image/png', undefined],
    ['jpeg', 'image/jpeg', 0.8],
    ['webp', 'image/webp', 0.8],
  ] as const)('encodes %s with the right type and quality', async (format, type, quality) => {
    const result = await processImage('blob:image', config({ export: { format, quality: 80 } }));
    expect(toBlob).toHaveBeenCalledExactlyOnceWith(expect.any(Function), type, quality);
    expect(result).toEqual({ success: true, blob: expect.any(Blob) });
    if (result.success) expect([result.blob.type, result.blob.size]).toEqual([type, 5]);
  });

  it('returns a code when the image cannot be loaded', async () => {
    expect(await processImage('blob:broken', config())).toEqual({
      success: false,
      code: 'loadFailed',
      detail: 'The image cannot be shown',
    });
  });

  it('returns a code when the canvas is unavailable or cannot be encoded', async () => {
    toBlob.mockImplementation((callback) => callback(null));
    expect(await processImage('blob:image', config())).toEqual({
      success: false,
      code: 'encodeFailed',
      detail: 'No image/png of 400 × 200 pixels',
    });

    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    expect(await processImage('blob:image', config())).toEqual({
      success: false,
      code: 'canvasFailed',
      detail: 'No canvas of 400 × 200 pixels',
    });
  });

  it.each([
    ['an Error of the browser', new Error('tainted')],
    ['a value that is not an Error', 'tainted'],
  ])('survives %s', async (_label, thrown) => {
    toBlob.mockImplementation(() => {
      throw thrown;
    });
    expect(await processImage('blob:image', config())).toEqual({
      success: false,
      code: 'canvasFailed',
      detail: 'tainted',
    });
  });
});
