import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeSharePayload } from '@/lib/shareUrl';
import { pressOnceShown } from '@/test/pressOnceShown';
import { renderApp } from '@/test/renderApp';
import type { ImageStudioState } from './types';
import { imageStudioTool } from '.';

const STATE_KEY = 'yowu-devtools:image-studio:state';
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
      clearRect: () => {},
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

async function setup(state?: Partial<ImageStudioState>, file: File | null = image()) {
  if (state) localStorage.setItem(STATE_KEY, JSON.stringify({ state }));
  const view = renderApp(<imageStudioTool.Component />, '/image-studio/');
  if (file) {
    pickFile(file);
    await screen.findByAltText('Preview');
  }
  return view;
}

const stored = (): ImageStudioState => JSON.parse(localStorage.getItem(STATE_KEY)!).state;
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });

/** Header row and settings of a pipeline step */
const step = (title: string) =>
  within(screen.getByRole('group', { name: title }));
const field = (title: string, caption: string) =>
  step(title).getByText(caption, { selector: 'label' }).parentElement!.querySelector('input')!;
const enter = (title: string, caption: string, value: string) =>
  fireEvent.change(field(title, caption), { target: { value } });

const cropFields = () => ['X', 'Y', 'Width', 'Height'].map((name) => field('Crop', name).value);
const resizeFields = () => ['Width', 'Height'].map((name) => field('Resize', name).value);

describe('loading an image', () => {
  it('starts from the full image and announces the file', async () => {
    await setup();
    expect(screen.getByText('1000 × 500 • 2.0 KB')).toBeTruthy();
    expect(cropFields()).toEqual(['0', '0', '1000', '500']);
    expect(resizeFields()).toEqual(['1000', '500']);
    expect(toast.success).toHaveBeenCalledWith('File "photo.png" loaded successfully');
  });

  it('replaces the image and releases the previous one', async () => {
    await setup();
    imageSize = { width: 30, height: 40 };
    pickFile(image('b.webp', 'image/webp'));
    expect(await screen.findByText(/30 × 40 •/)).toBeTruthy();
    expect(screen.getByAltText('Preview').getAttribute('src')).toBe('blob:2');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith('blob:2');
  });

  it('refuses unsupported and oversized files, then recovers', async () => {
    await setup(undefined, null);
    pickFile(image('drawing.svg', 'image/svg+xml'));
    expect(screen.getByText('Unsupported image format')).toBeTruthy();

    const huge = image();
    Object.defineProperty(huge, 'size', { value: 50 * 1024 * 1024 + 1 });
    pickFile(huge);
    expect(screen.getByText('File is too large. Maximum size is 50MB.')).toBeTruthy();

    pickFile(image());
    await screen.findByAltText('Preview');
    expect(screen.queryByText(/too large/)).toBeNull();
  });

  it('reports a damaged file and releases it', async () => {
    imageSize = { width: 0, height: 0 };
    await setup(undefined, null);
    pickFile(image());
    expect(await screen.findByText('Failed to load image')).toBeTruthy();
    expect(screen.queryByAltText('Preview')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
  });
});

describe('export', () => {
  it('applies the edited steps and downloads the result', async () => {
    const { user } = await setup();
    for (const title of ['Crop', 'Rotate / Flip', 'Resize']) {
      await user.click(step(title).getByTitle('Enable'));
    }
    expect(screen.getByText('3 steps enabled')).toBeTruthy();

    enter('Crop', 'X', '100');
    enter('Crop', 'Width', '400');
    enter('Crop', 'Height', '200');
    await user.click(screen.getByTitle('Rotate 90° right'));
    await user.click(screen.getByTitle('Unlock aspect ratio'));
    enter('Resize', 'Width', '50');
    enter('Resize', 'Height', '80');
    await user.click(button(/ Contain$/));
    await user.click(screen.getByRole('option', { name: 'Stretch' }));
    await user.click(button('Download'));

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
    fireEvent.change(screen.getByRole('slider'), { target: { value: '60' } });
    fireEvent.change(screen.getByPlaceholderText('_edited'), { target: { value: '-web' } });
    expect(screen.getByText('여름.v2-web.jpg')).toBeTruthy();

    await user.click(button('Download'));
    await waitFor(() => expect(downloads).toEqual(['여름.v2-web.jpg']));
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.6);
  });

  it('shows the name the download will have', async () => {
    const { user } = await setup();
    expect(screen.getByText('photo_edited.png')).toBeTruthy();
    await user.click(button('Download'));
    await waitFor(() => expect(downloads).toEqual(['photo_edited.png']));
  });

  it('previews the rotation only while its step is on', async () => {
    const { user } = await setup({ rotateEnabled: true, rotation: 90, flipVertical: true });
    const transform = () => screen.getByAltText('Preview').parentElement!.style.transform;
    expect(transform()).toBe('rotate(90deg) scaleY(-1)');
    await user.click(step('Rotate / Flip').getByTitle('Disable'));
    expect(transform()).toBe('');
  });

  it('shows progress, reports a failure and allows another try', async () => {
    let finish: BlobCallback = () => {};
    toBlob.mockImplementationOnce((callback) => void (finish = callback));
    const { user } = await setup();
    await user.click(button('Download'));
    await waitFor(() => expect(toBlob).toHaveBeenCalledOnce());
    expect(button('Processing...').disabled).toBe(true);

    finish(null);
    expect(await screen.findByText('Failed to create blob from canvas')).toBeTruthy();
    expect(toast.error).toHaveBeenCalledWith('Failed to export image');
    expect(downloads).toEqual([]);

    await user.click(button('Download'));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(screen.queryByText('Failed to create blob from canvas')).toBeNull();
  });

  it('keeps WebP when the browser can write it', async () => {
    await setup({ exportFormat: 'webp' });
    expect(button('WebP').disabled).toBe(false);
    expect(stored().exportFormat).toBe('webp');
  });

  it('falls back to PNG when the browser cannot write WebP', async () => {
    webpSupported = false;
    const { user } = await setup({ exportFormat: 'webp' });
    expect(button('WebP').disabled).toBe(true);
    expect(screen.getByText('photo_edited.png')).toBeTruthy();
    await user.click(button('Download'));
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
  const pressCopy = () => fireEvent.keyDown(window, { key: 'c', ctrlKey: true });

  it('always writes a PNG, whatever the export format is', async () => {
    vi.stubGlobal('ClipboardItem', FakeClipboardItem);
    await setup({ exportFormat: 'jpeg', exportQuality: 10 });
    const write = vi.spyOn(navigator.clipboard, 'write').mockResolvedValue();
    pressCopy();
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Image copied to clipboard'));

    const [[item]] = write.mock.calls[0] as unknown as [[FakeClipboardItem]];
    expect(Object.keys(item.data)).toEqual(['image/png']);
    expect(item.data['image/png'].type).toBe('image/png');
    expect(downloads).toEqual([]);
  });

  it('reports a refused clipboard and an image that cannot be encoded', async () => {
    vi.stubGlobal('ClipboardItem', FakeClipboardItem);
    await setup();
    const write = vi
      .spyOn(navigator.clipboard, 'write')
      .mockRejectedValue(new Error('Write permission denied.'));
    pressCopy();
    expect(await screen.findByText('Write permission denied.')).toBeTruthy();
    expect(toast.error).toHaveBeenCalledWith('Failed to copy image to clipboard');

    toBlob.mockImplementation((callback) => callback(null));
    pressCopy();
    expect(await screen.findByText('Failed to create blob from canvas')).toBeTruthy();
    expect(write).toHaveBeenCalledOnce();
  });

  it('accepts the shortcut as soon as the image is shown', async () => {
    vi.stubGlobal('ClipboardItem', FakeClipboardItem);
    await setup(undefined, null);
    const write = vi.spyOn(navigator.clipboard, 'write').mockResolvedValue();
    // On an untouched page React happens to replace the listener early enough
    fireEvent.click(button('JPEG'));
    pickFile(image());
    await pressOnceShown(() => screen.queryByAltText('Preview'), { key: 'c', ctrlKey: true });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Image copied to clipboard'));
    expect(write).toHaveBeenCalledOnce();
  });

  it('accepts the shortcut again as soon as an error is shown', async () => {
    vi.stubGlobal('ClipboardItem', FakeClipboardItem);
    await setup();
    const write = vi
      .spyOn(navigator.clipboard, 'write')
      .mockRejectedValueOnce(new Error('Write permission denied.'))
      .mockResolvedValueOnce();
    pressCopy();
    await pressOnceShown(() => screen.queryByText('Write permission denied.'), {
      key: 'c',
      ctrlKey: true,
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Image copied to clipboard'));
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('leaves the shortcut alone in text fields and without an image', async () => {
    await setup(undefined, null);
    // fireEvent returns false when the default action was prevented
    expect(pressCopy()).toBe(true);
    pickFile(image());
    await screen.findByAltText('Preview');
    screen.getByPlaceholderText('_edited').focus();
    expect(pressCopy()).toBe(true);
    expect(toBlob).not.toHaveBeenCalled();
  });
});

describe('keyboard shortcuts', () => {
  it('exports with Ctrl+Enter once an image is loaded', async () => {
    await setup(undefined, null);
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(toBlob).not.toHaveBeenCalled();

    pickFile(image());
    await screen.findByAltText('Preview');
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(downloads).toEqual(['photo_edited.png']));
  });

  it('accepts Ctrl+Enter as soon as the image is shown', async () => {
    await setup(undefined, null);
    // On an untouched page React happens to replace the listener early enough
    fireEvent.click(button('JPEG'));
    pickFile(image());
    await pressOnceShown(() => screen.queryByAltText('Preview'), { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(downloads).toEqual(['photo_edited.jpg']));
  });

  it('opens the file picker with Ctrl+O', async () => {
    await setup(undefined, null);
    const picker = vi
      .spyOn(screen.getByLabelText(/Drop an image here/), 'click')
      .mockImplementation(() => {});
    expect(fireEvent.keyDown(window, { key: 'o', ctrlKey: true })).toBe(false);
    expect(picker).toHaveBeenCalledOnce();
  });

  it('opens the file picker with Ctrl+O when an image is loaded', async () => {
    await setup();
    const picker = vi
      .spyOn(screen.getByLabelText('Change File'), 'click')
      .mockImplementation(() => {});
    expect(fireEvent.keyDown(window, { key: 'o', ctrlKey: true })).toBe(false);
    expect(picker).toHaveBeenCalledOnce();
  });

  it('resets the pipeline with Ctrl+Shift+R, which reports a capital letter', async () => {
    await setup({ rotation: 90, rotateEnabled: true });
    expect(fireEvent.keyDown(window, { key: 'R', ctrlKey: true, shiftKey: true })).toBe(false);
    expect(stored()).toMatchObject({ rotation: 0, rotateEnabled: false });
  });

  it('resets the pipeline with ⌘⇧R instead of reloading', async () => {
    await setup({ rotation: 90, rotateEnabled: true });
    expect(fireEvent.keyDown(window, { key: 'r', metaKey: true, shiftKey: true })).toBe(false);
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
  const resetPipeline = () =>
    within(screen.getByRole('heading', { name: 'Pipeline' }).parentElement!).getByRole('button');

  it('returns the settings to the loaded image, not to the defaults', async () => {
    const { user } = await setup();
    await user.click(step('Resize').getByTitle('Enable'));
    enter('Resize', 'Width', '10');
    enter('Crop', 'X', '300');
    await user.click(button('JPEG'));

    await user.click(resetPipeline());
    expect(resizeFields()).toEqual(['1000', '500']);
    expect(cropFields()).toEqual(['0', '0', '1000', '500']);
    expect(stored()).toMatchObject({ resizeEnabled: false, exportFormat: 'png' });
    expect(screen.getByAltText('Preview')).toBeTruthy();
  });

  it('uses the default size when no image is loaded', async () => {
    const { user } = await setup({ resizeWidth: 5, resizeHeight: 6 }, null);
    await user.click(resetPipeline());
    expect(resizeFields()).toEqual(['1920', '1080']);
  });

  it('resets the crop and the transform on their own', async () => {
    const { user } = await setup({ cropEnabled: true, flipHorizontal: true, flipVertical: true });
    enter('Crop', 'Y', '100');
    await user.click(step('Crop').getByRole('button', { name: 'Reset' }));
    expect(cropFields()).toEqual(['0', '0', '1000', '500']);
    expect(stored().flipHorizontal).toBe(true);

    await user.click(button('Reset Transform'));
    expect(stored()).toMatchObject({ flipHorizontal: false, flipVertical: false });
  });

  it('removes the image as well when the whole tool is reset', async () => {
    const { user } = await setup();
    await user.click(screen.getByTitle('Reset Tool'));
    expect(screen.queryByAltText('Preview')).toBeNull();
    expect(screen.getByText('Drop an image here or click to browse')).toBeTruthy();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
    expect(button('Download').disabled).toBe(true);
  });
});

describe('settings', () => {
  it('stores what the panels change', async () => {
    const { user } = await setup({ cropEnabled: true, rotateEnabled: true, resizeEnabled: true });
    await user.click(button(/ Free$/));
    await user.click(screen.getByRole('option', { name: 'Custom' }));
    fireEvent.change(screen.getByDisplayValue('16'), { target: { value: '5' } });
    await user.click(button('Horizontal'));
    await user.click(button('Vertical'));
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
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1000, 500));
    const { container } = await setup({ cropEnabled: true, ...settings });
    fireEvent.mouseDown(container.querySelector('.cursor-se-resize')!, { clientX: 1000, clientY: 500 });
    fireEvent.mouseMove(document, { clientX: 700, clientY: 400 });
    fireEvent.mouseUp(document);
    await waitFor(() => expect(stored().cropArea!.width).toBeLessThan(1000));
    const { width, height } = stored().cropArea!;
    expect(width / height).toBeCloseTo(ratio, 10);
  });

  it('saves a preset and applies it again later', async () => {
    const { user } = await setup();
    await user.click(step('Resize').getByTitle('Enable'));
    enter('Resize', 'Width', '640');
    await user.click(button('Manage Presets'));
    await user.type(screen.getByPlaceholderText(/^Preset name/), 'Blog');
    await user.click(button('Save Preset'));
    await user.keyboard('{Escape}');

    await user.click(step('Resize').getByTitle('Disable'));
    enter('Resize', 'Width', '20');
    enter('Crop', 'X', '40');
    await user.click(button('Manage Presets'));
    await user.click(screen.getByText('Blog'));

    expect(resizeFields()).toEqual(['640', '320']);
    expect(stored().resizeEnabled).toBe(true);
    // the crop area belongs to the image, not to the preset
    expect(field('Crop', 'X').value).toBe('40');
    expect(screen.queryByRole('heading', { name: 'Manage Presets' })).toBeNull();
  });

  it('shares the settings without the crop area of the image', async () => {
    const { user } = await setup({ rotation: 180 });
    enter('Crop', 'X', '40');
    await user.click(screen.getByTitle('Share State'));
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
