import { ImageError } from './ImageError';

/** Rejects if the browser cannot show the image */
export const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new ImageError('loadFailed', 'The image cannot be shown'));
    image.src = url;
  });
