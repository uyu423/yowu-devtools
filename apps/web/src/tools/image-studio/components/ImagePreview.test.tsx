import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CropArea } from '../types';
import { ImagePreview } from './ImagePreview';

const t = (key: string) => key.split('.').at(-1)!;
const png = new File(['x'], 'a.png', { type: 'image/png' });
const text = new File(['x'], 'a.txt', { type: 'text/plain' });

type Props = Partial<ComponentProps<typeof ImagePreview>>;

/** Keeps the crop area in state, as the tool does */
function Harness({ cropArea = null, onCropAreaChange, ...props }: Props) {
  const [area, setArea] = useState<CropArea | null>(cropArea);
  return (
    <ImagePreview
      imageUrl="blob:image"
      metadata={{ fileName: 'a.png', fileSize: 2048, width: 1000, height: 1000, type: 'image/png' }}
      rotation={0}
      flipHorizontal={false}
      flipVertical={false}
      showCropOverlay
      onFileSelect={() => {}}
      t={t}
      {...props}
      cropArea={area}
      onCropAreaChange={(next) => {
        onCropAreaChange?.(next);
        setArea(next);
      }}
    />
  );
}

function setup(props: Props = {}) {
  const onFileSelect = vi.fn();
  const onCropAreaChange = vi.fn<(area: CropArea) => void>();
  render(<Harness onFileSelect={onFileSelect} onCropAreaChange={onCropAreaChange} {...props} />);
  return { onFileSelect, onCropAreaChange, user: userEvent.setup() };
}

describe('choosing a file', () => {
  it('accepts a picked file', async () => {
    const { user, onFileSelect } = setup({ imageUrl: null, metadata: null });
    await user.upload(screen.getByLabelText(/dropImageHere/), png);
    expect(onFileSelect).toHaveBeenCalledExactlyOnceWith(png);
  });

  it('ignores a cancelled file picker', () => {
    const { onFileSelect } = setup({ imageUrl: null, metadata: null });
    fireEvent.change(screen.getByLabelText(/dropImageHere/), { target: { files: [] } });
    expect(onFileSelect).not.toHaveBeenCalled();
  });

  it('accepts dropped images only', () => {
    const { onFileSelect } = setup({ imageUrl: null, metadata: null });
    const zone = screen.getByText('dropImageHere');
    fireEvent.drop(zone, { dataTransfer: { files: [text] } });
    fireEvent.drop(zone, { dataTransfer: { files: [] } });
    expect(onFileSelect).not.toHaveBeenCalled();
    fireEvent.drop(zone, { dataTransfer: { files: [png] } });
    expect(onFileSelect).toHaveBeenCalledExactlyOnceWith(png);
  });

  it('stops the browser from opening a dropped file', () => {
    setup({ imageUrl: null, metadata: null });
    const zone = screen.getByText('dropImageHere');
    const drop = createEvent.drop(zone, { dataTransfer: { files: [png] } });
    fireEvent(zone, drop);
    expect(drop.defaultPrevented).toBe(true);
  });

  it('accepts the first image on the clipboard', () => {
    const { onFileSelect } = setup();
    const item = (type: string, file: File | null) => ({ type, getAsFile: () => file });
    fireEvent.paste(document, {
      clipboardData: {
        items: [
          item('text/plain', text),
          item('image/png', null),
          item('image/png', png),
          item('image/png', new File(['y'], 'b.png')),
        ],
      },
    });
    expect(onFileSelect).toHaveBeenCalledExactlyOnceWith(png);
  });

  it('ignores a paste without data and pastes after unmounting', () => {
    const onFileSelect = vi.fn();
    const { unmount } = render(<Harness onFileSelect={onFileSelect} />);
    fireEvent.paste(document);
    unmount();
    fireEvent.paste(document, {
      clipboardData: { items: [{ type: 'image/png', getAsFile: () => png }] },
    });
    expect(onFileSelect).not.toHaveBeenCalled();
  });

  it('replaces the current image by picking or dropping', async () => {
    const { user, onFileSelect } = setup();
    await user.upload(screen.getByLabelText('changeFile'), png);
    const image = screen.getByAltText('Preview');
    fireEvent.dragOver(image);
    expect(screen.getByText('dropToReplace')).toBeTruthy();
    fireEvent.dragLeave(image);
    expect(screen.queryByText('dropToReplace')).toBeNull();
    fireEvent.dragOver(image);
    fireEvent.drop(image, { dataTransfer: { files: [png] } });
    expect(screen.queryByText('dropToReplace')).toBeNull();
    expect(onFileSelect).toHaveBeenCalledTimes(2);
  });
});

describe('preview', () => {
  it('shows the dimensions and file size', () => {
    setup();
    expect(screen.getByText('1000 × 1000 • 2.0 KB')).toBeTruthy();
  });

  it('mirrors first and turns second, like the export', () => {
    setup({ rotation: 90, flipHorizontal: true, flipVertical: true });
    // CSS applies the rightmost function first
    expect(screen.getByAltText('Preview').parentElement!.style.transform).toBe(
      'rotate(90deg) scaleX(-1) scaleY(-1)'
    );
  });

  it('places the crop frame in proportion to the image', () => {
    setup({ cropArea: { x: 100, y: 250, width: 500, height: 333.4 } });
    const { style } = screen.getByText('500 × 333').parentElement!;
    expect([style.left, style.top, style.width]).toEqual(['10%', '25%', '50%']);
    expect(parseFloat(style.height)).toBeCloseTo(33.34);
  });

  it.each([
    ['cropping is off', { showCropOverlay: false }],
    ['the image size is unknown', { metadata: null }],
  ])('hides the crop frame while %s', (_label, props) => {
    setup({ cropArea: { x: 0, y: 0, width: 200, height: 100 }, ...props });
    expect(screen.queryByText('200 × 100')).toBeNull();
  });

  it.each([
    [{ rotation: 90 as const }, 'translateX(-50%) rotate(-90deg)'],
    [{ flipHorizontal: true }, 'translateX(-50%) scaleX(-1)'],
    [{ flipVertical: true }, 'translateX(-50%) scaleY(-1)'],
    // the image is mirrored first and turned second, so the label undoes it in reverse
    [{ rotation: 90 as const, flipHorizontal: true }, 'translateX(-50%) scaleX(-1) rotate(-90deg)'],
    [{ rotation: 270 as const, flipVertical: true }, 'translateX(-50%) scaleY(-1) rotate(-270deg)'],
  ])('keeps the size label readable with %j', (props, transform) => {
    setup({ cropArea: { x: 0, y: 0, width: 200, height: 100 }, ...props });
    expect(screen.getByText('200 × 100').style.transform).toBe(transform);
  });
});

describe('dragging the crop frame', () => {
  const start: CropArea = { x: 200, y: 300, width: 400, height: 200 };
  const frame = () => screen.getByText(/^\d+ × \d+$/).parentElement!;
  const handle = (corner: string) =>
    frame().querySelector<HTMLElement>(`.cursor-${corner}-resize`)!;

  /** Screen pixels; the 1000px image is shown at 500px, so one pixel moves it by two */
  function drag(target: HTMLElement, ...moves: [x: number, y: number][]) {
    fireEvent.mouseDown(target, { clientX: 100, clientY: 100 });
    for (const [x, y] of moves) {
      fireEvent.mouseMove(document, { clientX: 100 + x, clientY: 100 + y });
    }
    fireEvent.mouseUp(document);
  }

  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(10, 20, 500, 500)
    );
  });

  it('moves with the pointer and stops when the button is released', () => {
    const { onCropAreaChange } = setup({ cropArea: start });
    drag(frame(), [10, 5], [20, -5]);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ ...start, x: 240, y: 290 });

    fireEvent.mouseMove(document, { clientX: 400, clientY: 400 });
    expect(onCropAreaChange).toHaveBeenCalledTimes(2);
  });

  it.each([
    [[-400, -400], { x: 0, y: 0 }],
    [[400, 400], { x: 600, y: 800 }],
  ] as const)('stays inside the image when moved by %j', ([x, y], position) => {
    const { onCropAreaChange } = setup({ cropArea: start });
    drag(frame(), [x, y]);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ ...start, ...position });
  });

  // The pointer moves 10px right and 20px down; the frame has to follow it on screen
  it.each([
    [{ rotation: 90 as const }, { x: 240, y: 280 }],
    [{ rotation: 180 as const }, { x: 180, y: 260 }],
    [{ rotation: 270 as const }, { x: 160, y: 320 }],
    [{ flipHorizontal: true }, { x: 180, y: 340 }],
    [{ flipVertical: true }, { x: 220, y: 260 }],
    [{ rotation: 90 as const, flipHorizontal: true }, { x: 160, y: 280 }],
  ])('follows the pointer on an image with %j', (props, position) => {
    const { onCropAreaChange } = setup({ cropArea: start, ...props });
    drag(frame(), [10, 20]);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ ...start, ...position });
  });

  it.each([
    ['nw', { x: 220, y: 340, width: 380, height: 160 }],
    ['ne', { x: 200, y: 340, width: 420, height: 160 }],
    ['sw', { x: 220, y: 300, width: 380, height: 240 }],
    ['se', { x: 200, y: 300, width: 420, height: 240 }],
  ])('moves only the %s corner', (corner, expected) => {
    const { onCropAreaChange } = setup({ cropArea: start });
    drag(handle(corner), [10, 20]);
    expect(onCropAreaChange).toHaveBeenLastCalledWith(expected);
  });

  it('keeps a minimum size and ends at the image border', () => {
    const { onCropAreaChange } = setup({ cropArea: start });
    drag(handle('se'), [-300, -300]);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ x: 200, y: 300, width: 50, height: 50 });
    drag(handle('se'), [900, 900]);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ x: 200, y: 300, width: 800, height: 700 });
  });

  // The handles turn with the image: the top left one of the frame stays the top left
  // corner of the crop area, wherever it is on screen.
  it.each([
    [{ rotation: 90 as const }, { x: 240, y: 280, width: 360, height: 220 }],
    [{ rotation: 180 as const }, { x: 180, y: 260, width: 420, height: 240 }],
    [{ rotation: 270 as const }, { x: 160, y: 320, width: 440, height: 180 }],
    [{ flipHorizontal: true }, { x: 180, y: 340, width: 420, height: 160 }],
    [{ flipVertical: true }, { x: 220, y: 260, width: 380, height: 240 }],
  ])('resizes the grabbed corner on an image with %j', (props, expected) => {
    const { onCropAreaChange } = setup({ cropArea: start, ...props });
    drag(handle('nw'), [10, 20]);
    expect(onCropAreaChange).toHaveBeenLastCalledWith(expected);
  });

  it.each([
    ['nw', [-400, -400], { x: 0, y: 0, width: 600, height: 500 }],
    ['ne', [400, -400], { x: 200, y: 0, width: 800, height: 500 }],
    ['sw', [-400, 400], { x: 0, y: 300, width: 600, height: 700 }],
    ['nw', [400, 400], { x: 550, y: 450, width: 50, height: 50 }],
    ['ne', [-400, 400], { x: 200, y: 450, width: 50, height: 50 }],
    ['sw', [400, -400], { x: 550, y: 300, width: 50, height: 50 }],
  ] as const)('keeps the opposite edges when %s is dragged by %j', (corner, [x, y], expected) => {
    const { onCropAreaChange } = setup({ cropArea: start });
    drag(handle(corner), [x, y]);
    expect(onCropAreaChange).toHaveBeenLastCalledWith(expected);
  });

  it('does not enlarge a selection that is already below the minimum', () => {
    const { onCropAreaChange } = setup({ cropArea: { x: 10, y: 10, width: 20, height: 30 } });
    drag(handle('nw'), [50, 50]);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ x: 10, y: 10, width: 20, height: 30 });
  });

  describe('with an aspect ratio', () => {
    // 2:1, like the start area. The corner follows the point of the diagonal next to the
    // pointer: 20 right and 40 down are (20 * 2 + 40) / 5 = 16 in height and 32 in width.
    it.each([
      ['se', { x: 200, y: 300, width: 432, height: 216 }],
      ['nw', { x: 232, y: 316, width: 368, height: 184 }],
      ['ne', { x: 200, y: 300, width: 400, height: 200 }], // 20 wider, 40 lower: no change
      ['sw', { x: 200, y: 300, width: 400, height: 200 }],
    ])('keeps it when the %s corner is dragged', (corner, expected) => {
      const { onCropAreaChange } = setup({ cropArea: start, cropRatio: 2 });
      drag(handle(corner), [10, 20]);
      expect(onCropAreaChange).toHaveBeenLastCalledWith(expected);
    });

    it('ends at the same size whichever way the pointer goes', () => {
      const { onCropAreaChange } = setup({ cropArea: start, cropRatio: 2 });
      drag(handle('se'), [-10, 0], [-10, -20], [-20, -20], [-20, -40]);
      // 40 left and 80 up: (40 * 2 + 80) / 5 = 32
      const { width, height, ...position } = onCropAreaChange.mock.lastCall![0];
      expect(position).toEqual({ x: 200, y: 300 });
      expect(width).toBeCloseTo(336);
      expect(height).toBeCloseTo(168);
    });

    it.each([
      // The side that reaches the image border first limits the other one
      ['se', 2, [400, 400], { x: 200, y: 300, width: 800, height: 400 }],
      ['se', 1, [400, 400], { x: 200, y: 300, width: 700, height: 700 }],
      ['nw', 2, [-400, -400], { x: 0, y: 200, width: 600, height: 300 }],
      ['nw', 0.5, [-400, -400], { x: 350, y: 0, width: 250, height: 500 }],
      ['ne', 2, [400, -400], { x: 200, y: 100, width: 800, height: 400 }],
      ['sw', 1, [-400, 400], { x: 0, y: 300, width: 600, height: 600 }],
      // Neither side gets shorter than 50
      ['se', 2, [-400, -400], { x: 200, y: 300, width: 100, height: 50 }],
      ['nw', 0.5, [400, 400], { x: 550, y: 400, width: 50, height: 100 }],
    ] as const)('keeps it when %s at %d:1 is dragged by %j', (corner, cropRatio, [x, y], expected) => {
      const { onCropAreaChange } = setup({ cropArea: start, cropRatio });
      drag(handle(corner), [x, y]);
      expect(onCropAreaChange).toHaveBeenLastCalledWith(expected);
    });

    // The pointer moves 20 right and 40 down on screen. In the unrotated image that is:
    it.each([
      [{ rotation: 90 as const }, { x: 200, y: 300, width: 424, height: 212 }], // 40, -20
      [{ rotation: 180 as const }, { x: 200, y: 300, width: 368, height: 184 }], // -20, -40
      [{ rotation: 270 as const }, { x: 200, y: 300, width: 376, height: 188 }], // -40, 20
      [{ flipHorizontal: true }, { x: 200, y: 300, width: 400, height: 200 }], // -20, 40
      [{ rotation: 90 as const, flipVertical: true }, { x: 200, y: 300, width: 440, height: 220 }], // 40, 20
    ])('keeps it on an image with %j', (props, expected) => {
      const { onCropAreaChange } = setup({ cropArea: start, cropRatio: 2, ...props });
      drag(handle('se'), [10, 20]);
      expect(onCropAreaChange).toHaveBeenLastCalledWith(expected);
    });

    it('applies it to a selection that has another shape', () => {
      const { onCropAreaChange } = setup({
        cropArea: { x: 0, y: 0, width: 1000, height: 1000 },
        cropRatio: 2,
      });
      drag(handle('se'), [-100, 0]);
      // 800 x 1000: (800 * 2 + 1000) / 5 = 520, but the width ends at the border
      expect(onCropAreaChange).toHaveBeenLastCalledWith({ x: 0, y: 0, width: 1000, height: 500 });
    });

    it('does not enlarge a selection that is already below the minimum', () => {
      const { onCropAreaChange } = setup({
        cropArea: { x: 10, y: 10, width: 40, height: 20 },
        cropRatio: 2,
      });
      drag(handle('se'), [-50, -50]);
      expect(onCropAreaChange).toHaveBeenLastCalledWith({ x: 10, y: 10, width: 40, height: 20 });
    });
  });

  // 1000 x 500 shown at 400 x 200 inside a padded 600 x 384 box: one pixel is 2.5
  it.each([
    [0, 400, 200, { x: 225, y: 150 }],
    [90, 200, 400, { x: 250, y: 75 }],
  ] as const)('measures the image, not its box, at %i°', (rotation, width, height, position) => {
    vi.mocked(Element.prototype.getBoundingClientRect).mockImplementation(function (
      this: Element
    ) {
      return this.tagName === 'IMG'
        ? new DOMRect(100, 92, width, height)
        : new DOMRect(0, 0, 600, 384);
    });
    const area = { x: 200, y: 100, width: 100, height: 100 };
    const { onCropAreaChange } = setup({
      cropArea: area,
      rotation,
      metadata: { fileName: 'a.png', fileSize: 1, width: 1000, height: 500, type: 'image/png' },
    });
    drag(frame(), [10, 20]);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ ...area, ...position });
  });
});
