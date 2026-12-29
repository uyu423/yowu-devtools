import { act, createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeSharePayload } from '@/lib/shareUrl';
import { buildToolStateKey } from '@/lib/storageKeys';
import { readStoredTool } from '@/test/leavePage';
import { pressOnceShown } from '@/test/pressOnceShown';
import { renderApp } from '@/test/renderApp';
import type { ImageStudioState } from './types';
import { imageStudioTool } from '.';

// Full-page tests get slow when other test files run in parallel
vi.setConfig({ testTimeout: 20_000 });

const STATE_KEY = buildToolStateKey('image-studio');
const image = (name = 'photo.png', type = 'image/png') =>
  new File([new Uint8Array(2048)], name, { type });

let imageSize: { width: number; height: number };
let webpSupported: boolean;
let toBlob: ReturnType<typeof vi.fn<HTMLCanvasElement['toBlob']>>;
let drawn: { canvas: HTMLCanvasElement; args: number[] }[];
let downloads: string[];

beforeEach(() => {
  imageSize = { width: 1000, height: 500 };
  webpSupported = true;
  drawn = [];
  downloads = [];
  let urls = 0;
  URL.createObjectURL = vi.fn(() => `blob:${++urls}`);
  URL.revokeObjectURL = vi.fn();

  vi.stubGlobal(
    'Image',
    class {
      onload?: () => void;
      onerror?: () => void;
      width = imageSize.width;
      height = imageSize.height;
      set src(_url: string) {
        queueMicrotask(() => (this.width ? this.onload?.() : this.onerror?.()));
      }
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement
  ) {
    return {
      drawImage: (_source: unknown, ...args: number[]) => drawn.push({ canvas: this, args }),
      translate: () => {},
      rotate: () => {},
      scale: () => {},
    } as unknown as null;
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(
    (type) => `data:${webpSupported ? type : 'image/png'};base64,`
  );
  toBlob = vi.fn<HTMLCanvasElement['toBlob']>((callback, type) =>
    callback(new Blob(['x'], { type }))
  );
  HTMLCanvasElement.prototype.toBlob = function (...args) {
    toBlob.apply(this, args);
  };
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    downloads.push(this.download);
  });
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});

const pickFile = (file: File) =>
  fireEvent.change(screen.getByLabelText(/Drop an image here|Change File/), {
    target: { files: [file] },
  });
const queryImage = () => screen.queryByRole<HTMLImageElement>('img', { name: /^photo/ });

async function setup(state?: Partial<ImageStudioState>, file: File | null = image()) {
  if (state) localStorage.setItem(STATE_KEY, JSON.stringify({ state }));
  const view = renderApp(<imageStudioTool.Component />, '/image-studio/');
  if (file) {
    pickFile(file);
    await screen.findByAltText(file.name);
  }
  return view;
}

const stored = (): ImageStudioState => readStoredTool('image-studio').state;
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const toggle = (step: 'Crop' | 'Rotate / Flip' | 'Resize') =>
  screen.getByRole('switch', { name: step });
const field = (name: string) => screen.getByRole<HTMLInputElement>('spinbutton', { name });
/** Only one step with fields for width and height can be open */
const enter = (name: string, value: string) =>
  fireEvent.change(field(name), { target: { value } });
const enterSuffix = (value: string) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'File Name Suffix' }), {
    target: { value },
  });
const alertText = () => screen.getByRole('alert').textContent;

const FULL_AREA = { x: 0, y: 0, width: 1000, height: 500 };

describe('loading an image', () => {
  it('starts from the full image and announces the file', async () => {
    await setup();
    expect(screen.getByText('1000 × 500, 2 KB')).toBeTruthy();
    expect(stored()).toMatchObject({
      cropArea: FULL_AREA,
      resizeWidth: 1000,
      resizeHeight: 500,
    });
    expect(toast.success).toHaveBeenCalledWith('File "photo.png" loaded successfully');
  });

  it('replaces the image and releases the previous one', async () => {
    const { unmount } = await setup();
    imageSize = { width: 30, height: 40 };
    pickFile(image('photo2.webp', 'image/webp'));
    expect(await screen.findByText(/^30 × 40,/)).toBeTruthy();
    expect(queryImage()!.getAttribute('src')).toBe('blob:2');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith('blob:2');
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:2');
  });

  it('refuses unsupported and oversized files, then recovers', async () => {
    await setup(undefined, null);
    pickFile(image('drawing.svg', 'image/svg+xml'));
    expect(alertText()).toBe('Unsupported image format');

    const huge = image();
    Object.defineProperty(huge, 'size', { value: 50 * 1024 * 1024 + 1 });
    pickFile(huge);
    expect(alertText()).toBe('File is too large. Maximum size is 50MB.');

    pickFile(image());
    await screen.findByAltText('photo.png');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reports a damaged file and releases it', async () => {
    imageSize = { width: 0, height: 0 };
    await setup(undefined, null);
    pickFile(image());
    expect(await screen.findByText('Failed to load image')).toBeTruthy();
    expect(queryImage()).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
  });
});

describe('pasting', () => {
  const item = (type: string, file: File | null) => ({ type, getAsFile: () => file });
  const paste = (items?: ReturnType<typeof item>[]) =>
    fireEvent.paste(document.body, items && { clipboardData: { items } });

  it('opens the first image in the clipboard', async () => {
    await setup(undefined, null);
    paste([
      item('text/html', null),
      item('image/png', image('photo-a.png')),
      item('image/png', image('photo-b.png')),
    ]);
    expect(await screen.findByAltText('photo-a.png')).toBeTruthy();
    expect(URL.createObjectURL).toHaveBeenCalledOnce();
  });

  it('ignores a clipboard without an image', async () => {
    await setup(undefined, null);
    paste([item('text/plain', null)]);
    // Some browsers send no data at all
    fireEvent(document.body, createEvent.paste(document.body));
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('stops listening when the page is left', async () => {
    const { unmount } = await setup(undefined, null);
    unmount();
    paste([item('image/png', image())]);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });
});

describe('export', () => {
  it('applies the edited steps and downloads the result', async () => {
    const { user } = await setup();
    await user.click(toggle('Crop'));
    enter('X (px)', '100');
    enter('Width (px)', '400');
    enter('Height (px)', '200');
    // Close it: resizing has fields with the same names
    await user.click(button(/^1\s*Crop$/));
    await user.click(toggle('Rotate / Flip'));
    await user.click(button('Rotate 90° right'));
    await user.click(toggle('Resize'));
    expect(screen.getByText('Steps on: 3')).toBeTruthy();
    await user.click(screen.getByRole('checkbox', { name: 'Lock aspect ratio' }));
    enter('Width (px)', '50');
    enter('Height (px)', '80');
    await user.click(button(/Contain$/));
    await user.click(screen.getByRole('option', { name: 'Stretch' }));
    await user.click(button('Run & Export'));

    await waitFor(() => expect(downloads).toEqual(['photo_edited.png']));
    expect(drawn.map(({ canvas }) => [canvas.width, canvas.height])).toEqual([
      [1000, 500],
      [400, 200],
      [200, 400],
      [50, 80],
    ]);
    expect(drawn[1].args.slice(0, 4)).toEqual([100, 0, 400, 200]);
    expect(toast.success).toHaveBeenLastCalledWith('File downloaded successfully');
  });

  it('uses the chosen format, quality and suffix', async () => {
    const { user } = await setup(undefined, image('여름.v2.png'));
    await user.click(button('JPEG'));
    enter('Quality', '60');
    enterSuffix('-web');
    expect(screen.getByText('여름.v2-web.jpg')).toBeTruthy();

    await user.click(button('Run & Export'));
    await waitFor(() => expect(downloads).toEqual(['여름.v2-web.jpg']));
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.6);
  });

  it('shows the name the download will have', async () => {
    const { user } = await setup();
    expect(screen.getByText('photo_edited.png')).toBeTruthy();
    await user.click(button('Run & Export'));
    await waitFor(() => expect(downloads).toEqual(['photo_edited.png']));
  });

  it('previews the rotation only while its step is on', async () => {
    const { user } = await setup({ rotateEnabled: true, rotation: 90, flipVertical: true });
    const transform = () => queryImage()!.parentElement!.style.transform;
    expect(transform()).toBe('rotate(90deg) scaleY(-1)');
    await user.click(toggle('Rotate / Flip'));
    expect(transform()).toBe('');
  });

  it('shows progress, reports a failure and allows another try', async () => {
    let finish: BlobCallback = () => {};
    toBlob.mockImplementationOnce((callback) => void (finish = callback));
    const { user } = await setup();
    await user.click(button('Run & Export'));
    await waitFor(() => expect(toBlob).toHaveBeenCalledOnce());
    expect(button('Run & Export').getAttribute('aria-busy')).toBe('true');
    // Neither starts a second time
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    await user.click(button('Copy to Clipboard'));
    expect(toBlob).toHaveBeenCalledOnce();

    await act(async () => finish(null));
    expect(alertText()).toContain('Failed to export image');
    expect(alertText()).toContain('Choose a smaller size and try again.');
    await user.click(button('Details'));
    expect(screen.getByText('No image/png of 1000 × 500 pixels')).toBeTruthy();
    expect(downloads).toEqual([]);

    await user.click(button('Run & Export'));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says that an image is missing until one is opened', async () => {
    const { user } = await setup(undefined, null);
    await user.click(button('Run & Export'));
    expect(alertText()).toBe('Choose an image first.');
    expect(toBlob).not.toHaveBeenCalled();
    pickFile(image());
    await screen.findByAltText('photo.png');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps WebP when the browser can write it', async () => {
    await setup({ exportFormat: 'webp' });
    expect(button('WebP').getAttribute('aria-pressed')).toBe('true');
    expect(stored().exportFormat).toBe('webp');
  });

  it('falls back to PNG when the browser cannot write WebP', async () => {
    webpSupported = false;
    const { user } = await setup({ exportFormat: 'webp' });
    expect(button('WebP').disabled).toBe(true);
    expect(screen.getByText('photo_edited.png')).toBeTruthy();
    await user.click(button('Run & Export'));
    await waitFor(() => expect(downloads).toEqual(['photo_edited.png']));
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/png', undefined);
    // The choice stays saved for a browser that can write it
    expect(stored().exportFormat).toBe('webp');
  });
});

describe('copying to the clipboard', () => {
  class FakeClipboardItem {
    data: Record<string, Blob>;
    constructor(data: Record<string, Blob>) {
      this.data = data;
    }
  }
  beforeEach(() => {
    vi.stubGlobal('ClipboardItem', FakeClipboardItem);
  });
  const pressCopy = () => fireEvent.keyDown(window, { key: 'c', ctrlKey: true });
  const waitForCopy = () =>
    waitFor(() => expect(toast.success).toHaveBeenCalledWith('Image copied to clipboard'));

  it('always writes a PNG, whatever the export format is', async () => {
    const { user } = await setup({ exportFormat: 'jpeg', exportQuality: 10 });
    const write = vi.spyOn(navigator.clipboard, 'write').mockResolvedValue();
    await user.click(button('Copy to Clipboard'));
    await waitForCopy();

    const [[item]] = write.mock.calls[0] as unknown as [[FakeClipboardItem]];
    expect(Object.keys(item.data)).toEqual(['image/png']);
    expect(item.data['image/png'].type).toBe('image/png');
    expect(downloads).toEqual([]);
  });

  it('reports a refused clipboard and an image that cannot be encoded', async () => {
    const { user } = await setup();
    const write = vi
      .spyOn(navigator.clipboard, 'write')
      .mockRejectedValueOnce(new Error('Write permission denied.'))
      .mockRejectedValueOnce('denied');
    pressCopy();
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Failed to copy image to clipboard'
    );
    await user.click(button('Details'));
    expect(screen.getByText('Write permission denied.')).toBeTruthy();

    // Not every browser rejects with an Error
    pressCopy();
    await waitFor(() => expect(write).toHaveBeenCalledTimes(2));
    await screen.findByRole('alert');
    await user.click(button('Details'));
    expect(screen.getByText('denied')).toBeTruthy();

    toBlob.mockImplementation((callback) => callback(null));
    pressCopy();
    expect(await screen.findByText(/Choose a smaller size/)).toBeTruthy();
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('accepts the shortcut as soon as the image is shown', async () => {
    await setup(undefined, null);
    const write = vi.spyOn(navigator.clipboard, 'write').mockResolvedValue();
    // On an untouched page React happens to replace the listener early enough
    fireEvent.click(button('JPEG'));
    pickFile(image());
    await pressOnceShown(queryImage, { key: 'c', ctrlKey: true });
    await waitForCopy();
    expect(write).toHaveBeenCalledOnce();
  });

  it('accepts the shortcut again as soon as an error is shown', async () => {
    await setup();
    const write = vi
      .spyOn(navigator.clipboard, 'write')
      .mockRejectedValueOnce(new Error('Write permission denied.'))
      .mockResolvedValueOnce();
    pressCopy();
    await pressOnceShown(() => screen.queryByRole('alert'), { key: 'c', ctrlKey: true });
    await waitForCopy();
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('leaves the shortcut alone in text fields, for selected text and without an image', async () => {
    await setup(undefined, null);
    // fireEvent returns false when the default action was prevented
    expect(pressCopy()).toBe(true);
    pickFile(image());
    await screen.findByAltText('photo.png');
    const suffix = screen.getByRole('textbox', { name: 'File Name Suffix' });
    act(() => suffix.focus());
    expect(pressCopy()).toBe(true);
    act(() => suffix.blur());
    window.getSelection()!.selectAllChildren(screen.getByText('photo_edited.png'));
    expect(pressCopy()).toBe(true);
    expect(toBlob).not.toHaveBeenCalled();
    window.getSelection()!.removeAllRanges();
    vi.spyOn(navigator.clipboard, 'write').mockResolvedValue();
    expect(pressCopy()).toBe(false);
    await waitForCopy();
  });
});

describe('keyboard shortcuts', () => {
  it('exports with Ctrl+Enter once an image is loaded', async () => {
    await setup(undefined, null);
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(toBlob).not.toHaveBeenCalled();

    pickFile(image());
    await screen.findByAltText('photo.png');
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(downloads).toEqual(['photo_edited.png']));
  });

  it('accepts Ctrl+Enter as soon as the image is shown', async () => {
    await setup(undefined, null);
    // On an untouched page React happens to replace the listener early enough
    fireEvent.click(button('JPEG'));
    pickFile(image());
    await pressOnceShown(queryImage, { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(downloads).toEqual(['photo_edited.jpg']));
  });

  it.each([
    ['no image', null],
    ['an image', image()],
  ])('opens the file picker with Ctrl+O and %s', async (_label, file) => {
    await setup(undefined, file);
    const picker = vi
      .spyOn(screen.getByLabelText(/Drop an image here|Change File/), 'click')
      .mockImplementation(() => {});
    expect(fireEvent.keyDown(window, { key: 'o', ctrlKey: true })).toBe(false);
    expect(picker).toHaveBeenCalledOnce();
  });

  it.each([
    // Browsers report a capital letter
    ['Ctrl+Shift+R', { key: 'R', ctrlKey: true, shiftKey: true }],
    ['⌘⇧R instead of reloading', { key: 'r', metaKey: true, shiftKey: true }],
  ])('resets the pipeline with %s', async (_label, keys) => {
    await setup({ rotation: 90, rotateEnabled: true });
    expect(fireEvent.keyDown(window, keys)).toBe(false);
    expect(stored()).toMatchObject({ rotation: 0, rotateEnabled: false });
  });

  it('closes the preset window with Escape', async () => {
    const { user } = await setup(undefined, null);
    await user.click(button('Manage Presets'));
    expect(screen.getByRole('dialog', { name: 'Manage Presets' })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Manage Presets' })).toBeNull();
    expect(document.activeElement).toBe(button('Manage Presets'));
    // nothing left to close
    expect(fireEvent.keyDown(window, { key: 'Escape' })).toBe(true);
  });
});

describe('resetting', () => {
  it('returns the settings to the loaded image, not to the defaults', async () => {
    const { user } = await setup();
    await user.click(toggle('Resize'));
    enter('Width (px)', '10');
    await user.click(toggle('Crop'));
    enter('X (px)', '300');
    await user.click(button('JPEG'));

    await user.click(button(/^Reset pipeline settings/));
    expect(stored()).toEqual({
      ...imageStudioTool.defaultState,
      cropArea: FULL_AREA,
      resizeWidth: 1000,
      resizeHeight: 500,
    });
    expect(queryImage()).toBeTruthy();
  });

  it('uses the default size when no image is loaded', async () => {
    const { user } = await setup({ resizeWidth: 5, resizeHeight: 6 }, null);
    await user.click(button(/^Reset pipeline settings/));
    expect(stored()).toEqual(imageStudioTool.defaultState);
  });

  it('resets the crop and the transform on their own', async () => {
    const { user } = await setup({
      cropEnabled: true,
      rotateEnabled: true,
      flipHorizontal: true,
      flipVertical: true,
    });
    enter('Y (px)', '100');
    expect(stored().cropArea).toEqual({ x: 0, y: 100, width: 1000, height: 400 });
    await user.click(button('Select All'));
    expect(stored()).toMatchObject({ cropArea: FULL_AREA, flipHorizontal: true });

    await user.click(button('Reset Transform'));
    expect(stored()).toMatchObject({ flipHorizontal: false, flipVertical: false });
  });

  it('removes the image as well when the whole tool is reset', async () => {
    const { user } = await setup();
    await user.click(button('Reset Tool'));
    expect(queryImage()).toBeNull();
    expect(screen.getByText('Drop an image here or click to browse')).toBeTruthy();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
  });
});

describe('settings', () => {
  it('stores what the panels change', async () => {
    const { user } = await setup({ cropEnabled: true, rotateEnabled: true, resizeEnabled: true });
    await user.click(button(/Free$/));
    await user.click(screen.getByRole('option', { name: 'Custom' }));
    enter('Ratio width', '5');
    await user.click(screen.getByRole('checkbox', { name: 'Horizontal' }));
    await user.click(screen.getByRole('checkbox', { name: 'Vertical' }));
    await user.click(button('Low (Fast)'));

    expect(stored()).toMatchObject({
      cropAspectRatio: 'custom',
      cropCustomRatio: { width: 5, height: 9 },
      flipHorizontal: true,
      flipVertical: true,
      resizeQuality: 'low',
    });
  });

  it.each([
    ['16:9', { cropAspectRatio: '16:9' }, 16 / 9],
    ['a custom ratio', { cropAspectRatio: 'custom', cropCustomRatio: { width: 1, height: 2 } }, 0.5],
    // 1000 x 500, 300 narrower and 100 lower
    ['no ratio', { cropAspectRatio: 'free' }, 700 / 400],
  ] as const)('resizes the crop frame with %s', async (_name, settings, ratio) => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 1000, 500)
    );
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    await setup({ cropEnabled: true, ...settings });
    const corner = button('Bottom right corner of the selection');
    fireEvent.pointerDown(corner, { clientX: 1000, clientY: 500 });
    fireEvent.pointerMove(corner, { clientX: 700, clientY: 400 });
    // Written once, at the end
    expect(stored().cropArea).toEqual(FULL_AREA);
    fireEvent.pointerUp(corner, { clientX: 700, clientY: 400 });
    const { width, height } = stored().cropArea!;
    expect(width).toBeLessThan(1000);
    expect(width / height).toBeCloseTo(ratio, 10);
  });

  it('saves a preset and applies it again later', async () => {
    const { user } = await setup();
    await user.click(toggle('Resize'));
    enter('Width (px)', '640');
    await user.click(button('Manage Presets'));
    await user.type(screen.getByPlaceholderText(/^Preset name/), 'Blog');
    await user.click(button('Save Preset'));
    expect(within(screen.getByRole('dialog')).getByText(/Resize/)).toBeTruthy();
    await user.keyboard('{Escape}');

    enter('Width (px)', '20');
    await user.click(toggle('Resize'));
    await user.click(toggle('Crop'));
    enter('X (px)', '40');
    await user.click(button('Manage Presets'));
    await user.click(screen.getByText('Blog'));

    expect(stored()).toMatchObject({
      resizeEnabled: true,
      resizeWidth: 640,
      resizeHeight: 320,
      cropEnabled: false,
      // the crop area belongs to the image, not to the preset
      cropArea: { x: 40, y: 0, width: 960, height: 500 },
    });
    expect(screen.queryByRole('dialog', { name: 'Manage Presets' })).toBeNull();
  });

  it('shares the settings without the crop area of the image', async () => {
    const { user } = await setup({ rotation: 180, cropEnabled: true });
    enter('X (px)', '40');
    await user.click(button(/^Share/));
    await user.click(button('Copy Link'));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Share link copied.'));

    const link = new URL(await navigator.clipboard.readText());
    expect(link.pathname).toBe('/image-studio/');
    const shared = decodeSharePayload<ImageStudioState>(
      new URLSearchParams(link.hash.slice(1)).get('d')!,
      'image-studio'
    );
    expect(shared).toMatchObject({ rotation: 180, resizeWidth: 1000, cropArea: null });
  });
});
