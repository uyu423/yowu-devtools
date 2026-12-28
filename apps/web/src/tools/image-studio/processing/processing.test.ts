import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyCrop,
  applyResize,
  applyRotate,
  calculateAspectRatioDimensions,
  calculateCropAreaFromAspectRatio,
  createCanvas,
  downloadBlob,
  executeAndDownload,
  executePipeline,
  formatFileSize,
  getFileExtension,
  getMimeType,
  getRotatedDimensions,
  previewPipeline,
  rotateClockwise,
  rotateCounterClockwise,
  type PipelineConfig,
  type ProcessingProgress,
} from '.';
import { cloneCanvas, disableSmoothing, drawImageToCanvas } from './utils';

type Rect = [x: number, y: number, width: number, height: number];
interface Draw {
  source: { width: number; height: number };
  from: Rect;
  to: Rect;
  /** Canvas transform [a, b, c, d, e, f] at the time of the call */
  matrix: number[];
  smoothing: string | false;
}

const draws = new WeakMap<HTMLCanvasElement, Draw[]>();
const drawOn = (canvas: HTMLCanvasElement) => draws.get(canvas)![0];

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
  clearRect() {}
  drawImage(source: Draw['source'], ...args: number[]) {
    const whole: Rect = [0, 0, source.width, source.height];
    const [from, to] =
      args.length === 8
        ? [args.slice(0, 4) as Rect, args.slice(4) as Rect]
        : [whole, [args[0], args[1], args[2] ?? source.width, args[3] ?? source.height] as Rect];
    this.calls.push({
      source,
      from,
      to,
      matrix: this.matrix,
      smoothing: this.imageSmoothingEnabled && this.imageSmoothingQuality,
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
let imageSize = { width: 400, height: 200 };

beforeEach(() => {
  imageSize = { width: 400, height: 200 };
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
      width = imageSize.width;
      height = imageSize.height;
      set src(url: string) {
        queueMicrotask(() => (url === 'blob:broken' ? this.onerror?.() : this.onload?.()));
      }
    }
  );
  URL.createObjectURL = vi.fn(() => 'blob:result');
  URL.revokeObjectURL = vi.fn();
});

const canvasOf = (width: number, height: number) => createCanvas(width, height).canvas;
const sizeOf = ({ width, height }: { width: number; height: number }) => [width, height];

describe('crop', () => {
  it('copies the selected region at its original scale', () => {
    const output = applyCrop(canvasOf(400, 200), { x: 50, y: 20, width: 120, height: 80 });
    expect(sizeOf(output)).toEqual([120, 80]);
    expect(drawOn(output)).toMatchObject({ from: [50, 20, 120, 80], to: [0, 0, 120, 80] });
  });

  it('cuts a region that reaches past the right and bottom edges', () => {
    const output = applyCrop(canvasOf(400, 200), { x: 350, y: 150, width: 100, height: 100 });
    expect(sizeOf(output)).toEqual([50, 50]);
    expect(drawOn(output).from).toEqual([350, 150, 50, 50]);
  });

  it.each([
    ['cuts what lies left of and above the image', { x: -10, y: -20, width: 100, height: 100 }, [0, 0, 90, 80]],
    ['keeps one pixel of a region beyond the image', { x: 500, y: 300, width: 50, height: 50 }, [399, 199, 1, 1]],
    ['keeps one pixel of a region before the image', { x: -80, y: 0, width: 50, height: 50 }, [0, 0, 1, 50]],
  ])('%s', (_label, area, from) => {
    const output = applyCrop(canvasOf(400, 200), area);
    expect(drawOn(output).from).toEqual(from);
    expect(sizeOf(output)).toEqual(from.slice(2));
  });

  it('rounds to whole pixels and keeps at least one', () => {
    const output = applyCrop(canvasOf(400, 200), { x: 1.4, y: 2.6, width: 0.2, height: 10.5 });
    expect(drawOn(output).from).toEqual([1, 3, 1, 11]);
  });

  it('returns the source untouched when everything is selected', () => {
    const source = canvasOf(400, 200);
    expect(applyCrop(source, { x: 0, y: 0, width: 400, height: 200 })).toBe(source);
  });

  it.each([
    ['a square from a wide image', 400, 200, 1, { x: 100, y: 0, width: 200, height: 200 }],
    ['a wide area from a tall image', 160, 400, 16 / 9, { x: 0, y: 155, width: 160, height: 90 }],
  ])('centres %s', (_label, width, height, ratio, expected) => {
    expect(calculateCropAreaFromAspectRatio(width, height, ratio)).toEqual(expected);
  });
});

describe('resize', () => {
  it.each([
    ['a wide image between bars above and below', 400, 200, [0, 25, 100, 50]],
    ['a tall image between bars at the sides', 200, 400, [25, 0, 50, 100]],
  ])('contain fits %s', (_label, width, height, to) => {
    const output = applyResize(canvasOf(width, height), {
      width: 100,
      height: 100,
      mode: 'contain',
      quality: 'high',
    });
    expect(sizeOf(output)).toEqual([100, 100]);
    expect(drawOn(output)).toMatchObject({ from: [0, 0, width, height], to });
  });

  it.each([
    ['the sides of a wide image', 400, 200, [100, 0, 200, 200]],
    ['the top and bottom of a tall image', 200, 400, [0, 100, 200, 200]],
  ])('cover trims %s', (_label, width, height, from) => {
    const output = applyResize(canvasOf(width, height), {
      width: 100,
      height: 100,
      mode: 'cover',
      quality: 'medium',
    });
    expect(drawOn(output)).toMatchObject({ from, to: [0, 0, 100, 100] });
  });

  it('stretch fills the target with the whole image', () => {
    const output = applyResize(canvasOf(400, 200), {
      width: 30,
      height: 90,
      mode: 'stretch',
      quality: 'low',
    });
    expect(drawOn(output)).toMatchObject({ from: [0, 0, 400, 200], to: [0, 0, 30, 90] });
  });

  it.each(['low', 'medium', 'high'] as const)('draws with %s smoothing', (quality) => {
    const output = applyResize(canvasOf(4, 4), { width: 2, height: 2, mode: 'cover', quality });
    expect(drawOn(output).smoothing).toBe(quality);
  });

  it('returns the source when stretching to the same size', () => {
    const source = canvasOf(40, 20);
    const options = { width: 40, height: 20, mode: 'stretch', quality: 'high' } as const;
    expect(applyResize(source, options)).toBe(source);
  });

  it('derives the missing side from the source ratio', () => {
    expect(calculateAspectRatioDimensions(1920, 1080, 1280, 1, 'width')).toEqual({
      width: 1280,
      height: 720,
    });
    expect(calculateAspectRatioDimensions(1920, 1080, 1, 360, 'height')).toEqual({
      width: 640,
      height: 360,
    });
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
    (rotation, flipHorizontal, flipVertical, size, topLeft, topRight) => {
      const output = applyRotate(canvasOf(40, 20), { rotation, flipHorizontal, flipVertical });
      expect(sizeOf(output)).toEqual(size);
      expect(project(drawOn(output), 0, 0)).toEqual(topLeft);
      expect(project(drawOn(output), 40, 0)).toEqual(topRight);
      expect(getRotatedDimensions(40, 20, rotation)).toEqual({ width: size[0], height: size[1] });
    }
  );

  it('returns the source when there is nothing to do', () => {
    const source = canvasOf(40, 20);
    expect(
      applyRotate(source, { rotation: 0, flipHorizontal: false, flipVertical: false })
    ).toBe(source);
  });

  it('steps through quarter turns and wraps around', () => {
    expect([0, 90, 180, 270].map((r) => rotateClockwise(r as 0))).toEqual([90, 180, 270, 0]);
    expect([0, 90, 180, 270].map((r) => rotateCounterClockwise(r as 0))).toEqual([
      270, 0, 90, 180,
    ]);
  });
});

describe('utilities', () => {
  it.each([
    [0, '0 B'],
    [1023, '1023 B'],
    [1536, '1.5 KB'],
    [50 * 1024 * 1024, '50.00 MB'],
  ])('formats %i bytes', (bytes, expected) => {
    expect(formatFileSize(bytes)).toBe(expected);
  });

  it('treats unknown formats as PNG', () => {
    expect([getMimeType('jpeg'), getFileExtension('jpeg')]).toEqual(['image/jpeg', '.jpg']);
    expect([getMimeType('webp'), getFileExtension('webp')]).toEqual(['image/webp', '.webp']);
    expect([getMimeType('tiff'), getFileExtension('tiff')]).toEqual(['image/png', '.png']);
  });

  it('clones a canvas into a separate one with the same content', () => {
    const source = canvasOf(7, 5);
    const copy = cloneCanvas(source);
    expect(copy).not.toBe(source);
    expect(sizeOf(copy)).toEqual([7, 5]);
    expect(drawOn(copy)).toMatchObject({ source, from: [0, 0, 7, 5], to: [0, 0, 7, 5] });
  });

  it('draws at an offset, scaled only when both sizes are given', () => {
    const { canvas, ctx } = createCanvas(100, 100);
    const source = canvasOf(10, 20);
    disableSmoothing(ctx);
    drawImageToCanvas(source, ctx);
    drawImageToCanvas(source, ctx, 5, 6, 50, 60);
    expect(draws.get(canvas)).toMatchObject([
      { to: [0, 0, 10, 20], smoothing: false },
      { to: [5, 6, 50, 60], smoothing: false },
    ]);
  });

  it('downloads through a temporary link and releases the URL', () => {
    let clicked: { name: string; href: string; attached: boolean } | undefined;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicked = { name: this.download, href: this.href, attached: this.isConnected };
    });
    downloadBlob(new Blob(['x']), '사진.png');
    expect(clicked).toEqual({ name: '사진.png', href: 'blob:result', attached: true });
    expect(document.querySelector('a')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:result');
  });
});

describe('pipeline', () => {
  const config = (changes: Partial<PipelineConfig> = {}): PipelineConfig => ({
    crop: { enabled: false, area: null },
    resize: { enabled: false, width: 10, height: 10, mode: 'stretch', quality: 'high' },
    rotate: { enabled: false, rotation: 0, flipHorizontal: false, flipVertical: false },
    export: { format: 'png', quality: 80, fileName: 'photo.png' },
    ...changes,
  });
  const allSteps = config({
    crop: { enabled: true, area: { x: 10, y: 20, width: 300, height: 100 } },
    rotate: { enabled: true, rotation: 90, flipHorizontal: false, flipVertical: false },
    resize: { enabled: true, width: 50, height: 60, mode: 'stretch', quality: 'low' },
    export: { format: 'webp', quality: 80, fileName: 'photo.png' },
  });

  it('crops, then rotates, then resizes', async () => {
    const result = await executePipeline('blob:image', allSteps);
    expect(result).toMatchObject({
      success: true,
      metadata: { width: 50, height: 60, format: 'webp', size: 5 },
    });

    // Follow the canvases back from the exported one
    const resized = drawOn(toBlob.mock.contexts[0] as HTMLCanvasElement);
    expect(resized.from).toEqual([0, 0, 100, 300]);
    const rotated = drawOn(resized.source as HTMLCanvasElement);
    expect(sizeOf(rotated.source)).toEqual([300, 100]);
    const cropped = drawOn(rotated.source as HTMLCanvasElement);
    expect(cropped.from).toEqual([10, 20, 300, 100]);
    expect(sizeOf(cropped.source)).toEqual([400, 200]);
  });

  it('reports each step with growing progress', async () => {
    const seen: ProcessingProgress[] = [];
    await executePipeline('blob:image', allSteps, (progress) => seen.push(progress));
    expect(seen.map(({ stage, progress }) => [stage, progress])).toEqual([
      ['loading', 0],
      ['crop', 25],
      ['rotate', 50],
      ['resize', 75],
      ['export', 95],
      ['export', 100],
    ]);
  });

  it('skips steps that are off or have no effect', async () => {
    const stages: string[] = [];
    const result = await executePipeline(
      'blob:image',
      config({
        crop: { enabled: true, area: null },
        rotate: { enabled: true, rotation: 0, flipHorizontal: false, flipVertical: false },
      }),
      ({ stage }) => stages.push(stage)
    );
    expect(stages).toEqual(['loading', 'export', 'export']);
    expect(result.metadata).toMatchObject({ width: 400, height: 200 });
  });

  it.each([
    ['horizontal', true, false],
    ['vertical', false, true],
  ])('runs the rotate step for a %s flip alone', async (_label, flipHorizontal, flipVertical) => {
    const stages: string[] = [];
    await executePipeline(
      'blob:image',
      config({ rotate: { enabled: true, rotation: 0, flipHorizontal, flipVertical } }),
      ({ stage }) => stages.push(stage)
    );
    expect(stages).toContain('rotate');
  });

  it.each([
    ['png', 'image/png', undefined],
    ['jpeg', 'image/jpeg', 0.8],
    ['webp', 'image/webp', 0.8],
  ] as const)('encodes %s with the right type and quality', async (format, type, quality) => {
    await executePipeline(
      'blob:image',
      config({ export: { format, quality: 80, fileName: 'a' } })
    );
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), type, quality);
  });

  it('returns an error when the image cannot be loaded', async () => {
    expect(await executePipeline('blob:broken', config())).toEqual({
      success: false,
      error: 'Failed to load image',
    });
  });

  it('returns an error when the canvas is unavailable or cannot be encoded', async () => {
    toBlob.mockImplementation((callback) => callback(null));
    expect(await executePipeline('blob:image', config())).toEqual({
      success: false,
      error: 'Failed to create blob from canvas',
    });

    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    expect(await executePipeline('blob:image', config())).toEqual({
      success: false,
      error: 'Failed to get canvas 2D context',
    });
  });

  it('survives a thrown value that is not an Error', async () => {
    toBlob.mockImplementation(() => {
      throw 'tainted';
    });
    expect(await executePipeline('blob:image', config())).toEqual({
      success: false,
      error: 'Unknown error occurred',
    });
  });

  it('downloads with the extension of the export format', async () => {
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      names.push(this.download);
    });
    const save = (url: string, fileName: string) =>
      executeAndDownload(
        url,
        config({ export: { format: 'jpeg', quality: 80, fileName } })
      );
    await save('blob:image', 'holiday.v2.png');
    await save('blob:image', 'no-extension');
    const failed = await save('blob:broken', 'never.png');

    expect(failed.success).toBe(false);
    expect(names).toEqual(['holiday.v2.jpg', 'no-extension.jpg']);
  });

  it('previews as an object URL, or null on failure', async () => {
    expect(await previewPipeline('blob:image', config())).toBe('blob:result');
    expect(await previewPipeline('blob:broken', config())).toBeNull();
  });
});
