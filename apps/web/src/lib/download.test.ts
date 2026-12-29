import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { downloadFile } from './download';

const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:file');
const revokeObjectURL = vi.fn();
const original = {
  createObjectURL: URL.createObjectURL,
  revokeObjectURL: URL.revokeObjectURL,
};
const clicked: string[] = [];

beforeEach(() => {
  clicked.length = 0;
  Object.assign(URL, { createObjectURL, revokeObjectURL });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    expect(this.isConnected).toBe(true);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    clicked.push(`${this.href} ${this.download}`);
  });
});

afterEach(() => {
  Object.assign(URL, original);
  vi.restoreAllMocks();
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
});

it('saves text with its type and cleans up', async () => {
  downloadFile('{"a":1}', '응답.json', 'application/json');

  expect(clicked).toEqual(['blob:file 응답.json']);
  const [blob] = createObjectURL.mock.calls[0];
  expect(blob.type).toBe('application/json');
  expect(await blob.text()).toBe('{"a":1}');
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:file');
  expect(document.querySelector('a')).toBeNull();
});

it('saves a blob as it is', () => {
  const blob = new Blob(['x'], { type: 'image/png' });
  downloadFile(blob, 'image.png');
  expect(createObjectURL.mock.calls[0][0]).toBe(blob);
});
