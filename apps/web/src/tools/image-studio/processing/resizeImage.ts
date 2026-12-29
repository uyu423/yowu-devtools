import type { Size } from '@/components/studio/cropArea';
import type { ResizeMode, ResizeQuality } from '../types';
import { createCanvas } from './canvas';

export interface ResizeConfig extends Size {
  mode: ResizeMode;
  quality: ResizeQuality;
}

type Rect = [x: number, y: number, width: number, height: number];

const getWhole = ({ width, height }: Size): Rect => [0, 0, width, height];

/** Largest area in the middle of `outer` that has the shape of `shape` */
function fitInside(shape: Size, outer: Size): Rect {
  const ratio = shape.width / shape.height;
  const isLimitedByWidth = ratio > outer.width / outer.height;
  const width = isLimitedByWidth
    ? outer.width
    : Math.round(outer.height * ratio);
  const height = isLimitedByWidth
    ? Math.round(outer.width / ratio)
    : outer.height;
  return [
    Math.round((outer.width - width) / 2),
    Math.round((outer.height - height) / 2),
    width,
    height,
  ];
}

export function resizeImage(source: HTMLCanvasElement, config: ResizeConfig) {
  const { width, height, mode, quality } = config;
  const isSameSize = width === source.width && height === source.height;
  if (isSameSize && mode === 'stretch') return source;

  const { canvas, context } = createCanvas(width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = quality;
  // "cover" cuts off the image, "contain" leaves transparent edges
  const from = mode === 'cover' ? fitInside(config, source) : getWhole(source);
  const to = mode === 'contain' ? fitInside(source, config) : getWhole(config);
  context.drawImage(source, ...from, ...to);
  return canvas;
}
