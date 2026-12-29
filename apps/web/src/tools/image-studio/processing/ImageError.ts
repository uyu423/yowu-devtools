export type ImageErrorCode =
  | 'loadFailed'
  /** The browser has no memory for a canvas of this size, or refuses to draw on it */
  | 'canvasFailed'
  /** The canvas cannot be written as a file, which also happens if it is too large */
  | 'encodeFailed';

/** Error with a code for the page. The message is a technical detail. */
export class ImageError extends Error {
  readonly code: ImageErrorCode;

  constructor(code: ImageErrorCode, message: string) {
    super(message);
    this.name = 'ImageError';
    this.code = code;
  }
}
