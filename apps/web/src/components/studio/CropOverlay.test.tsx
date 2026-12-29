import { useState, type ComponentProps } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import type { CropArea } from './cropArea';
import { CropOverlay } from './CropOverlay';

type Props = Partial<ComponentProps<typeof CropOverlay>>;
const START: CropArea = { x: 200, y: 300, width: 400, height: 200 };
const upright = { rotation: 0, flipHorizontal: false, flipVertical: false } as const;

function setup({ area = START, ...props }: Props = {}) {
  const onChange = vi.fn<(area: CropArea) => void>();
  function Example() {
    const [current, setCurrent] = useState(area);
    return (
      <CropOverlay
        area={current}
        source={{ width: 1000, height: 1000 }}
        {...props}
        onChange={(next) => {
          setCurrent(next);
          onChange(next);
        }}
      />
    );
  }
  return { ...renderApp(<Example />), onChange };
}

const move = () => screen.getByRole('button', { name: 'Move selection' });
const corner = (place: string) =>
  screen.getByRole('button', { name: `${place} corner of the selection` });
const sizeLabel = () => screen.getByText(/^\d+ × \d+$/);

/** Screen pixels: the picture of 1000px is 500px wide, so one of them is two of its own */
function drag(target: HTMLElement, ...moves: [x: number, y: number][]) {
  fireEvent.pointerDown(target, { button: 0, clientX: 100, clientY: 100 });
  let last = { clientX: 100, clientY: 100 };
  for (const [x, y] of moves) {
    last = { clientX: 100 + x, clientY: 100 + y };
    fireEvent.pointerMove(target, last);
  }
  fireEvent.pointerUp(target, last);
}

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(10, 20, 500, 500)
  );
  // jsdom has no pointer that is really pressed
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
});

describe('place of the selection', () => {
  it('is in proportion to the picture', () => {
    setup({ area: { x: 100, y: 250, width: 500, height: 333.4 } });
    expect(sizeLabel().textContent).toBe('500 × 333');
    const { left, top, width, height } = sizeLabel().parentElement!.style;
    expect([left, top, width]).toEqual(['10%', '25%', '50%']);
    expect(parseFloat(height)).toBeCloseTo(33.34);
  });

  it('is told to screen readers', () => {
    setup({ area: { x: 1.6, y: 2.2, width: 799.7, height: 600.4 } });
    expect(screen.getByRole('status').textContent).toBe('X 2, Y 2, 800 × 600');
  });

  // The picture is flipped first and turned second, so the label undoes it in reverse
  it.each([
    [{ rotation: 90 }, 'translateX(-50%) rotate(-90deg)'],
    [{ flipHorizontal: true }, 'translateX(-50%) scaleX(-1)'],
    [{ flipVertical: true }, 'translateX(-50%) scaleY(-1)'],
    [{ rotation: 90, flipHorizontal: true }, 'translateX(-50%) scaleX(-1) rotate(-90deg)'],
    [{ rotation: 270, flipVertical: true }, 'translateX(-50%) scaleY(-1) rotate(-270deg)'],
  ] as const)('keeps the size readable with %j', (orientation, transform) => {
    setup({ orientation: { ...upright, ...orientation } });
    expect(sizeLabel().style.transform).toBe(transform);
  });
});

describe('dragging', () => {
  it('follows the pointer and saves once, at the end', () => {
    const { onChange } = setup();
    fireEvent.pointerDown(move(), { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(move(), { clientX: 110, clientY: 105 });
    fireEvent.pointerMove(move(), { clientX: 120, clientY: 95 });
    expect(sizeLabel().parentElement!.style.left).toBe('24%');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(move(), { clientX: 120, clientY: 95 });
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...START, x: 240, y: 290 });

    fireEvent.pointerMove(move(), { clientX: 400, clientY: 400 });
    fireEvent.pointerUp(move(), { clientX: 400, clientY: 400 });
    expect(onChange).toHaveBeenCalledOnce();
    expect(sizeLabel().parentElement!.style.left).toBe('24%');
  });

  it('captures the pointer, so that it may leave the picture', () => {
    const capture = vi.mocked(Element.prototype.setPointerCapture);
    setup();
    fireEvent.pointerDown(corner('Top left'), { button: 0, pointerId: 7 });
    expect(capture).toHaveBeenCalledExactlyOnceWith(7);
    expect(capture.mock.contexts[0]).toBe(corner('Top left'));
  });

  it('goes back when the browser takes the pointer away', () => {
    const { onChange } = setup();
    fireEvent.pointerDown(move(), { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(move(), { clientX: 150, clientY: 100 });
    fireEvent.pointerCancel(move());
    expect(sizeLabel().parentElement!.style.left).toBe('20%');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ignores a click, another button and a picture without a size', () => {
    const { onChange } = setup({ ratio: 1 });
    drag(corner('Top left'));
    fireEvent.pointerDown(move(), { button: 2, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(move(), { clientX: 150, clientY: 100 });
    fireEvent.pointerUp(move(), { clientX: 150, clientY: 100 });
    vi.mocked(Element.prototype.getBoundingClientRect).mockReturnValue(new DOMRect());
    drag(move(), [10, 10]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    [[-400, -400], { x: 0, y: 0 }],
    [[400, 400], { x: 600, y: 800 }],
  ] as const)('stays inside the picture when moved by %j', ([x, y], position) => {
    const { onChange } = setup();
    drag(move(), [x, y]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...START, ...position });
  });

  it.each([
    ['Top left', { x: 220, y: 340, width: 380, height: 160 }],
    ['Top right', { x: 200, y: 340, width: 420, height: 160 }],
    ['Bottom left', { x: 220, y: 300, width: 380, height: 240 }],
    ['Bottom right', { x: 200, y: 300, width: 420, height: 240 }],
  ])('moves only the %s corner', (place, expected) => {
    const { onChange } = setup();
    drag(corner(place), [10, 20]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(expected);
  });

  // 2:1. The corner follows the point of the diagonal next to the pointer: 20 right
  // and 40 down are (20 * 2 + 40) / 5 = 16 in height and 32 in width.
  it('keeps the ratio', () => {
    const { onChange } = setup({ ratio: 2 });
    drag(corner('Bottom right'), [-10, 40], [10, 20]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...START, width: 432, height: 216 });
  });

  // The pointer moves 10px right and 20px down; the selection has to follow it
  it.each([
    [{ rotation: 90 }, { x: 240, y: 280 }],
    [{ rotation: 180 }, { x: 180, y: 260 }],
    [{ rotation: 270 }, { x: 160, y: 320 }],
    [{ flipHorizontal: true }, { x: 180, y: 340 }],
    [{ flipVertical: true }, { x: 220, y: 260 }],
    [{ rotation: 90, flipHorizontal: true }, { x: 160, y: 280 }],
  ] as const)('follows the pointer on a picture with %j', (orientation, position) => {
    const { onChange } = setup({ orientation: { ...upright, ...orientation } });
    drag(move(), [10, 20]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...START, ...position });
  });

  // The names say where a corner is on the screen. On a picture turned by 90°, the top
  // right one is the top left one of the picture: right moves its top, down its left edge.
  it.each([
    [{ rotation: 90 }, 'Top right', { x: 240, y: 280, width: 360, height: 220 }],
    [{ rotation: 180 }, 'Bottom right', { x: 180, y: 260, width: 420, height: 240 }],
    [{ rotation: 270 }, 'Bottom left', { x: 160, y: 320, width: 440, height: 180 }],
    [{ flipHorizontal: true }, 'Top right', { x: 180, y: 340, width: 420, height: 160 }],
    [{ flipVertical: true }, 'Bottom left', { x: 220, y: 260, width: 380, height: 240 }],
  ] as const)('with %j, "%s" is the first corner of the picture', (orientation, place, expected) => {
    const { onChange } = setup({ orientation: { ...upright, ...orientation } });
    drag(corner(place), [10, 20]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(expected);
  });

  // 1000 x 500 shown at 400 x 200: one pixel is 2.5
  it.each([
    [0, 400, 200, { x: 225, y: 150 }],
    [90, 200, 400, { x: 250, y: 75 }],
  ] as const)('measures a wide picture at %i°', (rotation, width, height, position) => {
    vi.mocked(Element.prototype.getBoundingClientRect).mockReturnValue(
      new DOMRect(100, 92, width, height)
    );
    const area = { x: 200, y: 100, width: 100, height: 100 };
    const { onChange } = setup({
      area,
      source: { width: 1000, height: 500 },
      orientation: { ...upright, rotation },
    });
    drag(move(), [10, 20]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...area, ...position });
  });
});

describe('keyboard', () => {
  it('reaches the selection and its corners with Tab', async () => {
    const { user } = setup();
    const names = [];
    for (let stop = 0; stop < 5; stop++) {
      await user.tab();
      names.push(document.activeElement!.getAttribute('aria-label'));
    }
    expect(names).toEqual([
      'Move selection',
      'Top left corner of the selection',
      'Top right corner of the selection',
      'Bottom left corner of the selection',
      'Bottom right corner of the selection',
    ]);
  });

  it('moves the selection by 1 pixel, with Shift by 10', async () => {
    const { user, onChange } = setup();
    move().focus();
    await user.keyboard('{ArrowRight}{ArrowDown}{Shift>}{ArrowLeft}{ArrowUp}{/Shift}');
    expect(onChange.mock.calls.map(([{ x, y }]) => [x, y])).toEqual([
      [201, 300],
      [201, 301],
      [191, 301],
      [191, 291],
    ]);
    expect(screen.getByRole('status').textContent).toBe('X 191, Y 291, 400 × 200');
  });

  it('resizes from a corner', async () => {
    const { user, onChange } = setup();
    corner('Bottom right').focus();
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...START, width: 410 });
  });

  it('moves in the direction of the key on a turned picture', async () => {
    const { user, onChange } = setup({ orientation: { ...upright, rotation: 90 } });
    move().focus();
    // Right on the screen is up on the picture
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...START, y: 299 });
  });

  it('leaves other keys and shortcuts to the browser', () => {
    const { onChange } = setup();
    expect(fireEvent.keyDown(move(), { key: 'a' })).toBe(true);
    expect(fireEvent.keyDown(move(), { key: 'ArrowLeft', altKey: true })).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });
});
