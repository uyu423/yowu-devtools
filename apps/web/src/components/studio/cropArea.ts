/*
 * Selection of a part of a picture. All values are pixels of the picture. A dragged
 * selection has fractions, which are rounded where it is shown or used.
 */

export interface Size {
  width: number;
  height: number;
}

export interface CropArea extends Size {
  x: number;
  y: number;
}

/** Corner of the selection: north, south, west and east */
export type Corner = 'nw' | 'ne' | 'sw' | 'se';

/** How the picture is shown: first flipped, then turned clockwise */
export interface Orientation {
  rotation: 0 | 90 | 180 | 270;
  flipHorizontal: boolean;
  flipVertical: boolean;
}

/** "free", "custom", or a ratio of width to height such as "16:9" */
export function getRatio(name: string, custom: Size): number | undefined {
  if (name === 'free') return undefined;
  if (name === 'custom') return custom.width / custom.height;
  const [width, height] = name.split(':').map(Number);
  return width / height;
}

export const isSideways = ({ rotation }: Orientation) =>
  rotation === 90 || rotation === 270;

/** Smallest side of a selection */
const MIN_SIZE = 50;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** The whole side of a smaller picture */
export const getMinSize = (source: Size): Size => ({
  width: Math.min(MIN_SIZE, source.width),
  height: Math.min(MIN_SIZE, source.height),
});

export const getFullArea = ({ width, height }: Size): CropArea => ({
  x: 0,
  y: 0,
  width,
  height,
});

export const moveArea = (
  area: CropArea,
  dx: number,
  dy: number,
  source: Size
): CropArea => ({
  ...area,
  x: clamp(area.x + dx, 0, source.width - area.width),
  y: clamp(area.y + dy, 0, source.height - area.height),
});

/** Moves the two edges at a corner. The other two stay where they are. */
function resizeFreely(
  area: CropArea,
  corner: Corner,
  dx: number,
  dy: number,
  source: Size
): CropArea {
  // A selection that is already smaller must not jump to the minimum
  const minWidth = Math.min(MIN_SIZE, area.width);
  const minHeight = Math.min(MIN_SIZE, area.height);
  let left = area.x;
  let top = area.y;
  let right = area.x + area.width;
  let bottom = area.y + area.height;

  if (corner.includes('w')) left = clamp(left + dx, 0, right - minWidth);
  else right = clamp(right + dx, left + minWidth, source.width);
  if (corner.includes('n')) top = clamp(top + dy, 0, bottom - minHeight);
  else bottom = clamp(bottom + dy, top + minHeight, source.height);

  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Moves a corner. With a ratio (width / height) the result always has it. */
export function resizeArea(
  area: CropArea,
  corner: Corner,
  dx: number,
  dy: number,
  source: Size,
  ratio?: number
): CropArea {
  if (!ratio) return resizeFreely(area, corner, dx, dy, source);

  const isWest = corner.includes('w');
  const isNorth = corner.includes('n');
  const right = area.x + area.width;
  const bottom = area.y + area.height;
  // Space between the corner that stays and the border of the picture
  const maxWidth = isWest ? right : source.width - area.x;
  const maxHeight = isNorth ? bottom : source.height - area.y;
  // Both sides reach the minimum, unless the selection is already smaller
  const minWidth = Math.min(
    Math.max(MIN_SIZE, MIN_SIZE * ratio),
    area.width,
    area.height * ratio
  );

  // The corner moves to the point of the diagonal that is closest to the pointer.
  // Unlike one axis alone, this does not depend on the steps the pointer moves in.
  const pointerWidth = area.width + (isWest ? -dx : dx);
  const pointerHeight = area.height + (isNorth ? -dy : dy);
  const closestHeight =
    (pointerWidth * ratio + pointerHeight) / (ratio * ratio + 1);

  const width = clamp(
    closestHeight * ratio,
    minWidth,
    Math.min(maxWidth, maxHeight * ratio)
  );
  // Rounding must not push the selection over the border
  const height = Math.min(width / ratio, maxHeight);
  return {
    x: isWest ? right - width : area.x,
    y: isNorth ? bottom - height : area.y,
    width,
    height,
  };
}

/** Shrinks a selection to a ratio. It keeps its position and stays in the picture. */
export function fitToRatio(
  area: CropArea,
  ratio: number,
  source: Size
): CropArea {
  const maxHeight = source.height - area.y;
  let width = Math.min(area.width, source.width - area.x);
  let height = width / ratio;
  if (height > maxHeight) {
    height = Math.min(area.height, maxHeight);
    width = height * ratio;
  }
  return { ...area, width, height };
}

/** Changes one number of a selection. The size gives way to a new position. */
export function setAreaValue(
  area: CropArea,
  key: keyof CropArea,
  value: number,
  source: Size
): CropArea {
  const next = { ...area, [key]: value };
  return {
    ...next,
    width: Math.min(next.width, source.width - next.x),
    height: Math.min(next.height, source.height - next.y),
  };
}

/** Movement on the screen as movement on the picture before it was turned */
export function toPictureDelta(
  x: number,
  y: number,
  orientation: Orientation
): { dx: number; dy: number } {
  const turned = {
    0: [x, y],
    90: [y, -x],
    180: [-x, -y],
    270: [-y, x],
  }[orientation.rotation];
  return {
    dx: orientation.flipHorizontal ? -turned[0] : turned[0],
    dy: orientation.flipVertical ? -turned[1] : turned[1],
  };
}

/** Pixels of the picture for one pixel of the screen, from the size on the screen */
export function getScale(shown: Size, source: Size, orientation: Orientation) {
  const [width, height] = isSideways(orientation)
    ? [shown.height, shown.width]
    : [shown.width, shown.height];
  return { x: source.width / width, y: source.height / height };
}

/** Where a corner of the selection is on the screen */
export function getShownCorner(corner: Corner, orientation: Orientation): Corner {
  const shown = (['nw', 'ne', 'sw', 'se'] as const).find((candidate) => {
    const { dx, dy } = toPictureDelta(
      candidate.includes('w') ? -1 : 1,
      candidate.includes('n') ? -1 : 1,
      orientation
    );
    return corner === `${dy < 0 ? 'n' : 's'}${dx < 0 ? 'w' : 'e'}`;
  });
  return shown ?? corner;
}
