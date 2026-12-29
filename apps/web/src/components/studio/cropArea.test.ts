import { describe, expect, it } from 'vitest';
import {
  fitToRatio,
  getFullArea,
  getMinSize,
  getScale,
  getShownCorner,
  moveArea,
  resizeArea,
  setAreaValue,
  toPictureDelta,
  type Corner,
  type Orientation,
} from './cropArea';

const source = { width: 1920, height: 1080 };
const area = { x: 100, y: 100, width: 800, height: 600 };
const upright: Orientation = {
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
};

it('starts with the whole picture', () => {
  expect(getFullArea(source)).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
});

it('needs 50 pixels, or the whole side of a smaller picture', () => {
  expect(getMinSize(source)).toEqual({ width: 50, height: 50 });
  expect(getMinSize({ width: 20, height: 300 })).toEqual({ width: 20, height: 50 });
});

it.each([
  [20, 40, 120, 140],
  [5000, 5000, 1120, 480],
  [-5000, -5000, 0, 0],
])('moves by %d, %d and stays in the picture', (dx, dy, x, y) => {
  expect(moveArea(area, dx, dy, source)).toEqual({ ...area, x, y });
});

describe('resizing without a ratio', () => {
  it.each([
    ['nw', { x: 120, y: 120, width: 780, height: 580 }],
    ['ne', { x: 100, y: 120, width: 820, height: 580 }],
    ['sw', { x: 120, y: 100, width: 780, height: 620 }],
    ['se', { x: 100, y: 100, width: 820, height: 620 }],
  ] as const)('moves the %s corner and leaves the opposite one', (corner, result) => {
    expect(resizeArea(area, corner, 20, 20, source)).toEqual(result);
  });

  it.each([
    ['se', 5000, { ...area, width: 1820, height: 980 }],
    ['se', -5000, { ...area, width: 50, height: 50 }],
    ['nw', 5000, { x: 850, y: 650, width: 50, height: 50 }],
    ['nw', -5000, { x: 0, y: 0, width: 900, height: 700 }],
  ] as const)('stops %s at the border and at 50 pixels (%d)', (corner, delta, result) => {
    expect(resizeArea(area, corner, delta, delta, source)).toEqual(result);
  });

  it('does not enlarge a selection that is already smaller', () => {
    const small = { x: 0, y: 0, width: 20, height: 10 };
    expect(resizeArea(small, 'se', -5, -5, source)).toEqual(small);
  });
});

describe('resizing with a ratio', () => {
  const ratio = 16 / 9;
  const wide = { x: 480, y: 270, width: 960, height: 540 };

  it.each(['nw', 'ne', 'sw', 'se'] as const)(
    'keeps the ratio, the opposite corner and the border at %s',
    (corner) => {
      for (const [dx, dy] of [
        [30, 0],
        [0, -40],
        [-70, 90],
        [4000, 4000],
        [-4000, -4000],
      ]) {
        const next = resizeArea(wide, corner, dx, dy, source, ratio);
        expect(next.width / next.height).toBeCloseTo(ratio, 6);
        expect(next.height).toBeGreaterThanOrEqual(50);
        expect(next.x).toBeGreaterThanOrEqual(-1e-9);
        expect(next.y).toBeGreaterThanOrEqual(-1e-9);
        expect(next.x + next.width).toBeLessThanOrEqual(1920 + 1e-9);
        expect(next.y + next.height).toBeLessThanOrEqual(1080 + 1e-9);
        // The corner on the other side stays
        const fixedX = corner.includes('w') ? next.x + next.width : next.x;
        const fixedY = corner.includes('n') ? next.y + next.height : next.y;
        expect(fixedX).toBeCloseTo(corner.includes('w') ? 1440 : 480, 6);
        expect(fixedY).toBeCloseTo(corner.includes('n') ? 810 : 270, 6);
      }
    }
  );

  it('follows a pointer on the diagonal exactly', () => {
    const next = resizeArea(wide, 'se', 160, 90, source, ratio);
    expect(next.x).toBe(480);
    expect(next.y).toBe(270);
    expect(next.width).toBeCloseTo(1120, 6);
    expect(next.height).toBeCloseTo(630, 6);
  });
});

describe('changing to a ratio', () => {
  const start = { x: 100, y: 50, width: 800, height: 600 };
  it.each([
    ['1:1', 1, start, 800, 800],
    ['4:3', 4 / 3, start, 800, 600],
    ['16:9', 16 / 9, start, 800, 450],
    // 800 px wide would need 1422 px of height; 600 px high needs 337.5 px of width
    ['9:16', 9 / 16, start, 337.5, 600],
    ['1:1 near the bottom', 1, { x: 0, y: 700, width: 800, height: 300 }, 300, 300],
    ['16:9 near the corner', 16 / 9, { x: 1800, y: 900, width: 400, height: 100 }, 120, 67.5],
    ['4:3 near the bottom', 4 / 3, { x: 0, y: 900, width: 1920, height: 500 }, 240, 180],
  ])('%s', (_, ratio, from, width, height) => {
    expect(fitToRatio(from, ratio, source)).toEqual({ ...from, width, height });
  });
});

it.each([
  ['x', 1500, { ...area, x: 1500, width: 420 }],
  ['y', 1030, { ...area, y: 1030, height: 50 }],
  ['width', 5000, { ...area, width: 1820 }],
  ['height', 480, { ...area, height: 480 }],
] as const)('sets %s to %d inside of the picture', (key, value, result) => {
  expect(setAreaValue(area, key, value, source)).toEqual(result);
});

describe('a turned or flipped picture', () => {
  it.each([
    // Moving right on the screen, 10 pixels
    [{ ...upright }, 10, 0],
    [{ ...upright, rotation: 90 }, 0, -10],
    [{ ...upright, rotation: 180 }, -10, 0],
    [{ ...upright, rotation: 270 }, 0, 10],
    [{ ...upright, flipHorizontal: true }, -10, 0],
    [{ ...upright, flipVertical: true }, 10, 0],
    [{ rotation: 90, flipHorizontal: true, flipVertical: true }, 0, 10],
  ] as [Orientation, number, number][])('%j', (orientation, dx, dy) => {
    const delta = toPictureDelta(10, 0, orientation);
    expect(delta.dx).toBeCloseTo(dx);
    expect(delta.dy).toBeCloseTo(dy);
  });

  it('knows its scale from the size on the screen', () => {
    expect(getScale({ width: 960, height: 540 }, source, upright)).toEqual({ x: 2, y: 2 });
    // The sides are swapped on the screen
    expect(
      getScale({ width: 270, height: 480 }, source, { ...upright, rotation: 90 })
    ).toEqual({ x: 4, y: 4 });
  });

  it.each([
    [upright, ['nw', 'ne', 'sw', 'se']],
    [{ ...upright, rotation: 90 }, ['ne', 'se', 'nw', 'sw']],
    [{ ...upright, rotation: 180 }, ['se', 'sw', 'ne', 'nw']],
    [{ ...upright, rotation: 270 }, ['sw', 'nw', 'se', 'ne']],
    [{ ...upright, flipHorizontal: true }, ['ne', 'nw', 'se', 'sw']],
  ] as [Orientation, Corner[]][])('shows the corners of %j as %j', (orientation, shown) => {
    const corners: Corner[] = ['nw', 'ne', 'sw', 'se'];
    expect(corners.map((corner) => getShownCorner(corner, orientation))).toEqual(shown);
  });
});
