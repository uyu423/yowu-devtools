import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildToolStateKey } from '@/lib/storageKeys';
import { decodeSharePayload } from '@/lib/shareUrl';
import { renderApp } from '@/test/renderApp';
import { videoStudioTool } from '.';
import { cleanupFFmpeg, resetCancelledState } from './processing';
import type { VideoStudioState } from './types';

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const fake = vi.hoisted(() => {
  type LogHandler = (event: { message: string }) => void;
  const calls = {
    load: vi.fn(),
    exec: vi.fn(),
    writeFile: vi.fn(),
    readFile: vi.fn(),
    deleteFile: vi.fn(),
    terminate: vi.fn(),
    toBlobURL: vi.fn(),
  };
  const logHandlers: LogHandler[] = [];
  class FFmpeg {
    load = calls.load;
    exec = calls.exec;
    writeFile = calls.writeFile;
    readFile = calls.readFile;
    deleteFile = calls.deleteFile;
    terminate = calls.terminate;
    on(event: string, handler: LogHandler) {
      if (event === 'log') logHandlers.push(handler);
    }
  }
  const reset = () => {
    logHandlers.length = 0;
    Object.values(calls).forEach((fn) => fn.mockReset());
    calls.exec.mockResolvedValue(0);
    calls.readFile.mockResolvedValue(new Uint8Array([1, 2, 3]));
    calls.toBlobURL.mockImplementation(async (url: string) => `blob:${url}`);
  };
  return { ...calls, FFmpeg, logHandlers, reset };
});
vi.mock('@ffmpeg/ffmpeg', () => ({ FFmpeg: fake.FFmpeg }));
vi.mock('@ffmpeg/util', () => ({ toBlobURL: fake.toBlobURL }));

// Full-page tests get slow when other test files run in parallel
vi.setConfig({ testTimeout: 20_000 });

const MB = 1024 * 1024;
const downloads: { href: string; name: string; blocked: boolean }[] = [];
let loadEvent: 'loadedmetadata' | 'error';

/** Whether the browser would ask before closing the page. */
const asksBeforeUnload = () => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
  downloads.length = 0;
  loadEvent = 'loadedmetadata';
  vi.spyOn(console, 'log').mockImplementation(() => {});

  let urls = 0;
  URL.createObjectURL = vi.fn(() => `blob:${++urls}`);
  URL.revokeObjectURL = vi.fn();
  // jsdom loads no media: answer the metadata probe the tool makes
  vi.spyOn(HTMLMediaElement.prototype, 'src', 'set').mockImplementation(function (
    this: HTMLMediaElement
  ) {
    setTimeout(() => act(() => void this.dispatchEvent(new Event(loadEvent))));
  });
  vi.spyOn(HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(1920);
  vi.spyOn(HTMLVideoElement.prototype, 'videoHeight', 'get').mockReturnValue(1080);
  vi.spyOn(HTMLMediaElement.prototype, 'duration', 'get').mockReturnValue(60);
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    downloads.push({ href: this.href, name: this.download, blocked: asksBeforeUnload() });
  });
});
afterEach(() => {
  cleanupFFmpeg();
  resetCancelledState();
  Reflect.deleteProperty(URL, 'createObjectURL');
  Reflect.deleteProperty(URL, 'revokeObjectURL');
});

const videoFile = (name = 'holiday.mov', type = 'video/quicktime', size?: number) => {
  const file = new File(['data'], name, { type });
  file.arrayBuffer = async () => new Uint8Array([7, 8]).buffer;
  if (size) Object.defineProperty(file, 'size', { value: size });
  return file;
};
const choose = (file: File, label: RegExp = /Drop a video file here/) =>
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });

const open = () => {
  window.history.replaceState(null, '', '/video-studio/');
  return renderApp(
    <>
      <a href="/json/">JSON tool</a>
      <a href="#top">Same page</a>
      <videoStudioTool.Component />
    </>,
    '/video-studio/'
  );
};
async function openWithVideo() {
  const view = open();
  choose(videoFile());
  await screen.findByText('1920 × 1080 • 1:00.00');
  return view;
}
/** Leaves the export running until the returned function is called. */
function holdExport() {
  let finish!: (exitCode: number) => void;
  fake.exec.mockImplementation(
    (_args, _timeout, { signal }: { signal: AbortSignal }) =>
      new Promise((resolve, reject) => {
        finish = resolve;
        signal.addEventListener('abort', () => reject(new Error('terminated')));
      })
  );
  return () => act(async () => finish(0));
}
async function openWhileExporting() {
  const finish = holdExport();
  const view = await openWithVideo();
  await view.user.click(button('Run & Export'));
  await waitFor(() => expect(fake.exec).toHaveBeenCalled());
  return { ...view, finish };
}

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const toggle = (step: 0 | 1 | 2 | 3) => screen.getAllByTitle(/^(Enable|Disable)$/)[step];
const saved = (): VideoStudioState =>
  JSON.parse(localStorage.getItem(buildToolStateKey('video-studio'))!).state;
const command = () => (fake.exec.mock.lastCall![0] as string[]).join(' ');

describe('loading a video', () => {
  it('starts without a video and cannot export', () => {
    open();
    expect(screen.getByRole('heading', { name: /Video Studio/ })).toBeTruthy();
    expect(button('Run & Export').disabled).toBe(true);
    expect(asksBeforeUnload()).toBe(false);
  });

  it('prepares trim, crop and resize for the size and length of the video', async () => {
    await openWithVideo();
    expect(saved()).toMatchObject({
      trimStart: 0,
      trimEnd: 60,
      cropArea: { x: 0, y: 0, width: 1920, height: 1080 },
      resizeWidth: 1920,
      resizeHeight: 1080,
      thumbnailTime: 0,
    });
    expect(toast.success).toHaveBeenCalledWith('File "holiday.mov" loaded successfully');
    expect(button('Run & Export').disabled).toBe(false);
  });

  it.each([
    ['a file that is not a video', videoFile('a.pdf', 'application/pdf'), 'Unsupported video format'],
    ['a file above 500MB', videoFile('a.mp4', 'video/mp4', 500 * MB + 1), /Maximum size is 500MB/],
  ])('rejects %s', (_, file, message) => {
    open();
    choose(file);
    expect(screen.getByText(message)).toBeTruthy();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('accepts a file of exactly 500MB', async () => {
    open();
    choose(videoFile('a.mp4', 'video/mp4', 500 * MB));
    expect(await screen.findByText('1920 × 1080 • 1:00.00')).toBeTruthy();
  });

  it('reports a video the browser cannot read, until another one loads', async () => {
    loadEvent = 'error';
    open();
    choose(videoFile());
    expect(await screen.findByText('Failed to load video')).toBeTruthy();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');

    loadEvent = 'loadedmetadata';
    choose(videoFile());
    await screen.findByText('1920 × 1080 • 1:00.00');
    expect(screen.queryByText('Failed to load video')).toBeNull();
  });

  it('frees the previous video when it is replaced and the last one on leaving', async () => {
    const { unmount, container } = await openWithVideo();
    choose(videoFile('second.mp4', 'video/mp4'), /Change/);
    await waitFor(() =>
      expect(container.querySelector('video')!.getAttribute('src')).toBe('blob:2')
    );
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith('blob:2');
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:2');
  });

  it('forgets the video and the settings on reset', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle(0));
    await user.click(screen.getByTitle('Reset Tool'));
    expect(screen.getByText(/Drop a video file here/)).toBeTruthy();
    expect(saved()).toEqual(videoStudioTool.defaultState);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
  });
});

describe('exporting', () => {
  it('downloads the converted video under a new name', async () => {
    const { user } = await openWithVideo();
    await user.click(button('Run & Export'));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(command()).toBe(
      '-i input.mov -c:v libx264 -preset medium -crf 23 -c:a aac -b:a 128k -y output.mp4'
    );
    expect(downloads).toEqual([
      { href: 'blob:2', name: 'holiday_edited.mp4', blocked: false },
    ]);
    expect(toast.success).toHaveBeenLastCalledWith('File downloaded successfully');
    expect(button('Run & Export').disabled).toBe(false);
    expect(asksBeforeUnload()).toBe(false);
  });

  it('applies the settings made in every panel', async () => {
    const { user } = await openWithVideo();
    for (const step of [0, 2, 3] as const) await user.click(toggle(step));
    expect(screen.getByText('3 steps enabled')).toBeTruthy();

    await user.click(button('First 30s'));
    // Slider 0 is the trim start, 1 the trim end
    fireEvent.change(screen.getAllByRole('slider')[0], { target: { value: '5' } });
    // Number inputs: crop x, y, width, height, then resize width, height
    const type = (index: number, value: string) =>
      fireEvent.change(screen.getAllByRole('spinbutton')[index], { target: { value } });
    type(2, '1280');
    type(3, '720');
    type(0, '100');
    type(1, '40');
    await user.click(screen.getByTitle('Unlock aspect ratio'));
    type(4, '640');
    type(5, '480');
    await user.click(button('Contain'));
    await user.click(screen.getByRole('option', { name: 'Stretch' }));
    await user.click(button(/^WebM/));
    await user.click(button(/^High Quality/));
    fireEvent.change(screen.getByPlaceholderText('_edited'), { target: { value: '_web' } });

    await user.click(button('Run & Export'));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(command()).toBe(
      '-ss 5 -to 30 -i input.mov -vf crop=1280:720:100:40,scale=640:480 ' +
        '-c:v libvpx -crf 18 -b:v 1M -c:a libvorbis -b:a 128k -y output.webm'
    );
    expect(downloads[0].name).toBe('holiday_web.webm');
  });

  it('keeps cut segments with the saved settings', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle(1));
    await user.click(button('Add Segment'));
    expect(saved()).toMatchObject({
      cutEnabled: true,
      cutSegments: [{ start: 0, end: 10 }],
    });
  });

  it('shows the error when FFmpeg fails and allows another try', async () => {
    fake.exec.mockResolvedValueOnce(1);
    const { user } = await openWithVideo();
    await user.click(button('Run & Export'));
    expect(await screen.findByText('FFmpeg command failed with exit code 1')).toBeTruthy();
    expect(toast.error).toHaveBeenCalledWith('Failed to export video');
    expect(downloads).toEqual([]);

    await user.click(button('Run & Export'));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(screen.queryByText('FFmpeg command failed with exit code 1')).toBeNull();
  });

  it('shows progress while FFmpeg works', async () => {
    const { finish } = await openWhileExporting();
    act(() => fake.logHandlers.forEach((handler) => handler({ message: 'time=00:00:15.00' })));
    expect(screen.getByText('25%')).toBeTruthy();
    expect(screen.getByText('Processing: 0:15 / 1:00')).toBeTruthy();
    await finish();
    expect(downloads).toHaveLength(1);
    expect(screen.queryByText('25%')).toBeNull();
  });
});

describe('cancelling an export', () => {
  it('asks first, then stops without a download or an error', async () => {
    const { user } = await openWhileExporting();
    await user.click(button('Cancel'));
    await user.click(button('Continue'));
    expect(screen.queryByText('Cancel Processing?')).toBeNull();
    expect(fake.terminate).not.toHaveBeenCalled();

    await user.click(button('Cancel'));
    await user.click(button('Cancel Processing'));
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    expect(toast.info).toHaveBeenCalledWith('Video processing was cancelled');
    await waitFor(() => expect(button('Run & Export').disabled).toBe(false));
    expect(downloads).toEqual([]);
    expect(toast.error).not.toHaveBeenCalled();
    expect(asksBeforeUnload()).toBe(false);
  });

  it('asks when Escape is pressed', async () => {
    const { user } = await openWhileExporting();
    await user.keyboard('{Escape}');
    expect(screen.getByText('Cancel Processing?')).toBeTruthy();
    expect(fake.terminate).not.toHaveBeenCalled();
  });
});

describe('leaving during an export', () => {
  it('warns before the page is closed', async () => {
    const { finish } = await openWhileExporting();
    expect(asksBeforeUnload()).toBe(true);
    await finish();
    expect(asksBeforeUnload()).toBe(false);
  });

  it('holds links to other pages back, and the user can stay', async () => {
    const { user } = await openWhileExporting();
    expect(fireEvent.click(screen.getByText('JSON tool'))).toBe(false);
    expect(screen.getByText('Leave Page?')).toBeTruthy();
    await user.click(button('Stay on Page'));
    expect(screen.queryByText('Leave Page?')).toBeNull();
    expect(fake.terminate).not.toHaveBeenCalled();
  });

  it('lets links within the page through', async () => {
    await openWhileExporting();
    expect(fireEvent.click(screen.getByText('Same page'))).toBe(true);
    expect(screen.queryByText('Leave Page?')).toBeNull();
  });

  it('stops the export and navigates without a second warning when confirmed', async () => {
    // jsdom cannot navigate; it reports the attempt to its virtual console
    const navigated = vi.fn();
    const { jsdom } = globalThis as unknown as {
      jsdom: {
        virtualConsole: {
          removeAllListeners: (event: string) => void;
          on: (event: string, listener: (error: Error) => void) => void;
        };
      };
    };
    jsdom.virtualConsole.removeAllListeners('jsdomError');
    jsdom.virtualConsole.on('jsdomError', (error: Error) => navigated(error.message));
    const { user } = await openWhileExporting();
    fireEvent.click(screen.getByText('JSON tool'));
    expect(navigated).not.toHaveBeenCalled();
    await user.click(button('Leave Page'));
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    expect(navigated.mock.calls).toEqual([[expect.stringContaining('navigation')]]);
    expect(asksBeforeUnload()).toBe(false);
    expect(downloads).toEqual([]);
  });

  it('asks when a popstate event arrives and goes back once confirmed', async () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const { user } = await openWhileExporting();
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    expect(screen.getByText('Leave Page?')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
    await user.click(button('Leave Page'));
    expect(back).toHaveBeenCalledTimes(1);
    expect(fake.terminate).toHaveBeenCalledTimes(1);
  });

  it('leaves links alone when nothing is running', async () => {
    await openWithVideo();
    fireEvent.click(screen.getByText('Same page'));
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    expect(screen.queryByText('Leave Page?')).toBeNull();
  });
});

describe('extracting a thumbnail', () => {
  const openPanel = async () => {
    const view = await openWithVideo();
    await view.user.click(button(/^Extract Thumbnail/));
    return view;
  };

  it('downloads the frame at the chosen time in the chosen format', async () => {
    const { user } = await openPanel();
    await user.click(button('25%'));
    await user.click(button('PNG'));
    await user.click(button('Extract Thumbnail'));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(command()).toBe('-ss 15 -i input.mov -vframes 1 -q:v 2 -y thumbnail.png');
    expect(downloads).toEqual([
      { href: 'blob:2', name: 'holiday_thumbnail_15s.png', blocked: false },
    ]);
    expect(toast.success).toHaveBeenLastCalledWith('File downloaded successfully');
  });

  it('takes the end of the video slightly before the last moment', async () => {
    const { user } = await openPanel();
    await user.click(button('End'));
    await user.click(button('Extract Thumbnail'));
    await waitFor(() => expect(fake.exec).toHaveBeenCalled());
    const time = Number((fake.exec.mock.lastCall![0] as string[])[1]);
    expect(time).toBeGreaterThan(59);
    expect(time).toBeLessThan(60);
  });

  it('shows why the extraction failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fake.readFile.mockResolvedValue(new Uint8Array());
    const { user } = await openPanel();
    await user.click(button('Extract Thumbnail'));
    expect(await screen.findByText(/Extracted frame is empty/)).toBeTruthy();
    expect(toast.error).toHaveBeenCalledWith('Failed to extract thumbnail');
    expect(button('Extract Thumbnail').disabled).toBe(false);
    expect(downloads).toEqual([]);
  });

  it('does not run together with an export', async () => {
    const { user, finish } = await openWhileExporting();
    await user.click(button(/^Extract Thumbnail/));
    await user.click(button('Extract Thumbnail'));
    expect(toast.error).toHaveBeenCalledWith('Video export is in progress. Please wait.');
    expect(fake.exec).toHaveBeenCalledTimes(1);
    await finish();
  });

  it('does not allow an export meanwhile', async () => {
    const finish = holdExport();
    const { user } = await openPanel();
    await user.click(button('Extract Thumbnail'));
    await waitFor(() => expect(fake.exec).toHaveBeenCalled());
    expect(asksBeforeUnload()).toBe(true);

    await user.click(button('Run & Export'));
    expect(toast.error).toHaveBeenCalledWith(
      'Thumbnail extraction is in progress. Please wait.'
    );
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(fake.exec).toHaveBeenCalledTimes(1);
    await finish();
    expect(downloads).toHaveLength(1);
  });
});

describe('pipeline settings', () => {
  it('resets the pipeline to the full video, keeping the video', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle(0));
    await user.click(button('First 30s'));
    await user.click(button('720p (HD)'));
    await user.click(button(/^WebM/));
    await user.keyboard('{Meta>}{Shift>}r{/Shift}{/Meta}');
    expect(saved()).toEqual({
      ...videoStudioTool.defaultState,
      trimEnd: 60,
      cropArea: { x: 0, y: 0, width: 1920, height: 1080 },
      resizeWidth: 1920,
      resizeHeight: 1080,
    });
    expect(screen.getByText('1920 × 1080 • 1:00.00')).toBeTruthy();
    expect(toast.success).toHaveBeenLastCalledWith('Reset');
  });

  it('resets to the defaults when no video is loaded', async () => {
    const { user } = open();
    await user.click(toggle(3));
    await user.click(button('480p'));
    await user.keyboard('{Meta>}{Shift>}r{/Shift}{/Meta}');
    expect(saved()).toEqual(videoStudioTool.defaultState);
  });

  it('resets only the crop area from the crop panel', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle(2));
    fireEvent.change(screen.getAllByRole('spinbutton')[0], { target: { value: '300' } });
    expect(saved().cropArea).toEqual({ x: 300, y: 0, width: 1620, height: 1080 });
    await user.click(button('Reset'));
    expect(saved()).toMatchObject({
      cropEnabled: true,
      cropArea: { x: 0, y: 0, width: 1920, height: 1080 },
    });
  });

  it('saves the settings as a preset and brings them back', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle(3));
    await user.click(button('720p (HD)'));
    await user.click(button(/^WebM/));
    await user.click(button('Manage Presets'));
    await user.type(screen.getByPlaceholderText(/Preset name/), 'Small web');
    await user.click(button('Save Preset'));
    await user.keyboard('{Escape}');
    expect(screen.queryByText('Small web')).toBeNull();

    await user.keyboard('{Meta>}{Shift>}r{/Shift}{/Meta}');
    expect(saved()).toMatchObject({ resizeEnabled: false, exportFormat: 'mp4' });
    await user.click(button('Manage Presets'));
    await user.click(screen.getByText('Small web'));
    expect(saved()).toMatchObject({
      resizeEnabled: true,
      resizeWidth: 1280,
      resizeHeight: 720,
      exportFormat: 'webm',
    });
    expect(screen.queryByText('Small web')).toBeNull();
  });

  it('shares the pipeline but nothing specific to the loaded video', async () => {
    const { user } = await openWithVideo();
    const copy = vi.spyOn(navigator.clipboard, 'writeText');
    await user.click(toggle(3));
    await user.click(toggle(1));
    await user.click(button('Add Segment'));
    await user.click(button('480p'));
    await user.click(screen.getByTitle(/Share/));
    await user.click(button(/Copy Link/i));
    const url = new URL(copy.mock.calls[0][0]);
    const state = decodeSharePayload<VideoStudioState>(
      new URLSearchParams(url.hash.slice(1)).get('d')!,
      'video-studio'
    );
    expect(state).toMatchObject({
      resizeEnabled: true,
      resizeWidth: 854,
      resizeHeight: 480,
      cutSegments: [],
      cropArea: null,
    });
    expect(url.href).not.toContain('holiday');
  });
});

describe('keyboard shortcuts', () => {
  it('opens the file picker with Ctrl+O', async () => {
    const { user } = open();
    const picker = vi.spyOn(screen.getByLabelText(/Drop a video file here/), 'click');
    await user.keyboard('{Control>}o{/Control}');
    expect(picker).toHaveBeenCalledTimes(1);
  });

  it('exports with Ctrl+Enter once a video is loaded', async () => {
    const { user } = open();
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(screen.queryByText('Processing...')).toBeNull();
    choose(videoFile());
    await screen.findByText('1920 × 1080 • 1:00.00');
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(fake.exec).toHaveBeenCalledTimes(1);
  });
});
