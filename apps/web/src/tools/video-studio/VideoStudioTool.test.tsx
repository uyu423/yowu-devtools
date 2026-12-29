import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { flushSync } from 'react-dom';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { koKR } from '@/i18n/ko-KR';
import { buildToolStateKey, STORAGE_KEYS } from '@/lib/storageKeys';
import { decodeSharePayload } from '@/lib/shareUrl';
import { createVideoFile, fakeFFmpeg as fake } from '@/test/fakeFFmpeg';
import { readStoredTool } from '@/test/leavePage';
import { pressOnceShown } from '@/test/pressOnceShown';
import { renderApp } from '@/test/renderApp';
import { videoStudioTool } from '.';
import { cleanupFFmpeg } from './processing/ffmpeg';
import type { VideoStudioState } from './types';

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock('@ffmpeg/ffmpeg', () => import('@/test/fakeFFmpeg'));
vi.mock('@ffmpeg/util', () => import('@/test/fakeFFmpeg'));

// Full-page tests get slow when other test files run in parallel
vi.setConfig({ testTimeout: 20_000 });

const MB = 1024 * 1024;
/** Size and length of the open video */
const DETAILS = '1920 × 1080, 1:00.00';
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
  vi.spyOn(console, 'error').mockImplementation(() => {});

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
  Reflect.deleteProperty(URL, 'createObjectURL');
  Reflect.deleteProperty(URL, 'revokeObjectURL');
});

const videoFile = (name = 'holiday.mov', type = 'video/quicktime', size?: number) =>
  createVideoFile(name, type, size);
const choose = (file: File, label: RegExp = /Drop a video file here/) =>
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });

const open = (path = '/video-studio/') => {
  window.history.replaceState(null, '', path);
  return renderApp(
    <>
      <a href="/json/">JSON tool</a>
      <a href="#top">Same page</a>
      <videoStudioTool.Component />
    </>,
    path
  );
};
async function openWithVideo() {
  const view = open();
  choose(videoFile());
  await screen.findByText(DETAILS);
  return view;
}
/** Leaves the export running until the returned function is called. */
function holdExport() {
  const finish = fake.hold();
  return () => act(async () => finish());
}
async function openWhileExporting() {
  const finish = holdExport();
  const view = await openWithVideo();
  await view.user.click(button('Run & Export'));
  await waitFor(() => expect(fake.exec).toHaveBeenCalled());
  return { ...view, finish };
}

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const queryButton = (name: string) => screen.queryByRole('button', { name });
type Step = 'Trim' | 'Remove Segments' | 'Crop' | 'Resize';
const toggle = (step: Step) => screen.getByRole('switch', { name: step });
const slider = (name: string) => screen.getByRole<HTMLInputElement>('slider', { name });
const type = (role: 'textbox' | 'spinbutton', name: string, value: string) => {
  const input = screen.getByRole(role, { name });
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
};
const saved = (): VideoStudioState =>
  readStoredTool('video-studio').state;
const command = () => (fake.exec.mock.lastCall![0] as string[]).join(' ');
const log = (message: string) =>
  act(() => fake.logHandlers.forEach((handler) => handler({ message })));

describe('loading a video', () => {
  it('starts without a video and says that one is missing', async () => {
    const { user } = open();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Video Trimmer, Cropper & Converter'
    );
    await user.click(button('Run & Export'));
    expect(screen.getByRole('alert').textContent).toBe('Choose a video first.');
    expect(fake.load).not.toHaveBeenCalled();
    expect(asksBeforeUnload()).toBe(false);
    choose(videoFile());
    await screen.findByText(DETAILS);
    expect(screen.queryByRole('alert')).toBeNull();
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
    expect(screen.getByText('holiday.mov')).toBeTruthy();
    expect(toast.success).toHaveBeenCalledWith('File "holiday.mov" loaded successfully');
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

  it('accepts a dropped video and explains why another file cannot be opened', async () => {
    open();
    const drop = (file: File) =>
      fireEvent.drop(screen.getByText(/Drop a video file here/), {
        dataTransfer: { files: [file] },
      });
    drop(new File(['x'], 'notes.txt', { type: 'text/plain' }));
    expect(screen.getByRole('alert').textContent).toBe('Unsupported video format');
    drop(videoFile());
    expect(await screen.findByText(DETAILS)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('accepts a file of exactly 500MB', async () => {
    open();
    choose(videoFile('a.mp4', 'video/mp4', 500 * MB));
    expect(await screen.findByText(DETAILS)).toBeTruthy();
  });

  it.each([
    ['a large file on a phone', 'iPhone', 301 * MB, true],
    ['a small file on a phone', 'iPhone', 299 * MB, false],
    ['a large file on a computer', 'X11; Linux', 301 * MB, false],
  ])('warns about %s: %s', async (_, userAgent, size, warns) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
    open();
    choose(videoFile('big.mp4', 'video/mp4', size));
    await screen.findByText(DETAILS);
    expect(screen.queryByText(/performance issues on mobile/) !== null).toBe(warns);
  });

  it('reports a video the browser cannot read, until another one loads', async () => {
    loadEvent = 'error';
    open();
    choose(videoFile());
    expect(await screen.findByText('Failed to load video')).toBeTruthy();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');

    loadEvent = 'loadedmetadata';
    choose(videoFile());
    await screen.findByText(DETAILS);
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

  it('keeps the current video when the replacement cannot be read', async () => {
    const { container } = await openWithVideo();
    loadEvent = 'error';
    choose(videoFile('broken.mp4', 'video/mp4'), /Change/);
    expect(await screen.findByText('Failed to load video')).toBeTruthy();
    expect(container.querySelector('video')!.getAttribute('src')).toBe('blob:1');
    expect(vi.mocked(URL.revokeObjectURL).mock.calls).toEqual([['blob:2']]);
  });

  it('does not cut the segments of the previous video from a new one', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle('Remove Segments'));
    await user.click(button('Add Segment'));
    expect(saved().cutSegments).toHaveLength(1);
    choose(videoFile('second.mp4', 'video/mp4'), /Change/);
    await waitFor(() => expect(saved().cutSegments).toEqual([]));
  });

  it('suggests an even size for a video with an odd one', async () => {
    vi.spyOn(HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(853);
    vi.spyOn(HTMLVideoElement.prototype, 'videoHeight', 'get').mockReturnValue(480);
    const { user } = open();
    choose(videoFile());
    await screen.findByText('853 × 480, 1:00.00');
    expect(saved()).toMatchObject({ resizeWidth: 854, resizeHeight: 480 });
    await user.click(button('Run & Export'));
    await waitFor(() => expect(fake.exec).toHaveBeenCalled());
    expect(command()).toContain('-vf crop=852:480:0:0 ');
  });

  it('shows the start and the end of the trimmed range', async () => {
    const { user, container } = await openWithVideo();
    await user.click(toggle('Trim'));
    await user.click(button('Last 30s'));
    await user.click(screen.getByRole('textbox', { name: 'Start Time' }));
    expect(container.querySelector('video')!.currentTime).toBe(30);
    await user.click(screen.getByRole('textbox', { name: 'End Time' }));
    expect(container.querySelector('video')!.currentTime).toBe(60);
    expect(screen.getByTestId('trim-range').style.marginLeft).toBe('50%');
  });

  it('forgets the video and the settings on reset', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle('Trim'));
    await user.click(button('Reset Tool'));
    expect(screen.getByText(/Drop a video file here/)).toBeTruthy();
    expect(saved()).toEqual(videoStudioTool.defaultState);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
  });

  it('also stops a running export on reset', async () => {
    const { user } = await openWhileExporting();
    await user.click(button('Reset Tool'));
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    expect(asksBeforeUnload()).toBe(false);
    expect(downloads).toEqual([]);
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
    await waitFor(() =>
      expect(toast.success).toHaveBeenLastCalledWith('File downloaded successfully')
    );
    expect(button('Run & Export').disabled).toBe(false);
    expect(asksBeforeUnload()).toBe(false);
  });

  it('applies the settings made in every step', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle('Trim'));
    expect(screen.getByText('Steps on: 1')).toBeTruthy();
    await user.click(button('First 30s'));
    fireEvent.input(slider('Start Time'), { target: { value: '5' } });
    fireEvent.pointerUp(slider('Start Time'));

    // Both steps have fields for width and height
    await user.click(toggle('Crop'));
    type('spinbutton', 'Width (px)', '1280');
    type('spinbutton', 'Height (px)', '720');
    type('spinbutton', 'X (px)', '100');
    type('spinbutton', 'Y (px)', '40');
    // Close it again
    await user.click(button(/^3\s*Crop$/));

    await user.click(toggle('Resize'));
    expect(screen.getByText('Steps on: 3')).toBeTruthy();
    await user.click(screen.getByRole('checkbox', { name: 'Lock aspect ratio' }));
    type('spinbutton', 'Width (px)', '640');
    type('spinbutton', 'Height (px)', '480');
    await user.click(button(/Contain$/));
    await user.click(screen.getByRole('option', { name: 'Stretch' }));
    await user.click(button(/^WebM/));
    await user.click(button('High Quality'));
    type('textbox', 'File Name Suffix', '_web');

    await user.click(button('Run & Export'));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(command()).toBe(
      '-ss 5 -to 30 -i input.mov -vf crop=1280:720:100:40,scale=640:480,setsar=1 ' +
        '-c:v libvpx -crf 18 -b:v 1M -c:a libvorbis -b:a 128k -y output.webm'
    );
    expect(downloads[0].name).toBe('holiday_web.webm');
  });

  it('keeps cut segments with the saved settings', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle('Remove Segments'));
    await user.click(button('Add Segment'));
    expect(saved()).toMatchObject({
      cutEnabled: true,
      cutSegments: [{ start: 0, end: 10 }],
    });
  });

  it('names the codecs that the export uses', async () => {
    const { user } = await openWithVideo();
    expect(button(/^MP4/).textContent).toContain('MP4 (H.264)');
    await user.click(button(/^WebM/));
    expect(button(/^WebM/).textContent).toContain('WebM (VP8)');
    await user.click(button('Run & Export'));
    await waitFor(() => expect(fake.exec).toHaveBeenCalled());
    // libvpx is the VP8 encoder of FFmpeg, libvpx-vp9 the one for VP9
    expect(command()).toContain('-c:v libvpx ');
  });

  it('shows the length of the export without the removed segments', () => {
    const segments = (...times: [number, number][]) =>
      times.map(([start, end], index) => ({ id: String(index), start, end }));
    const outputDuration = (state: Partial<VideoStudioState>) => {
      localStorage.setItem(
        buildToolStateKey('video-studio'),
        JSON.stringify({
          state: { ...videoStudioTool.defaultState, trimStart: 10, trimEnd: 50, ...state },
          updatedAt: 0,
        })
      );
      const { unmount } = open();
      const text = screen.getByText('Output Duration').nextElementSibling!.textContent;
      unmount();
      return text;
    };
    // The length is 60 seconds until a video is open
    const trimEnabled = true;
    const cutEnabled = true;
    expect(outputDuration({ trimEnabled })).toBe('0:40.00');
    const inside = segments([20, 25]);
    expect(outputDuration({ trimEnabled, cutEnabled, cutSegments: inside })).toBe('0:35.00');
    expect(outputDuration({ trimEnabled, cutSegments: inside })).toBe('0:40.00');
    expect(outputDuration({ cutEnabled, cutSegments: inside })).toBe('0:55.00');
    // 20-30 is removed once; only 45-50 of the last one is in the trimmed range
    const overlapping = segments([20, 28], [24, 30], [0, 5], [45, 60]);
    expect(outputDuration({ trimEnabled, cutEnabled, cutSegments: overlapping })).toBe('0:25.00');
  });

  it('leaves removed segments out of the export', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle('Remove Segments'));
    await user.click(button('Add Segment'));
    await user.click(button('Run & Export'));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(command()).toContain("-vf select='not(gte(t,0)*lt(t,10))'");
    expect(command()).toContain("aselect='not(gte(t,0)*lt(t,10))'");
  });

  it('explains that nothing is left when the segments cover the whole video', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle('Remove Segments'));
    await user.click(button('Add Segment'));
    type('textbox', 'End Time', '1:00');
    await user.click(button('Run & Export'));
    expect(screen.getByText(/nothing left to export/)).toBeTruthy();
    expect(fake.exec).not.toHaveBeenCalled();
    expect(button('Run & Export').disabled).toBe(false);
  });

  it('shows the error when FFmpeg fails and allows another try', async () => {
    fake.exec.mockResolvedValueOnce(1);
    const { user } = await openWithVideo();
    await user.click(button('Run & Export'));
    expect((await screen.findByRole('alert')).textContent).toContain('Failed to export video');
    await user.click(button('Details'));
    expect(screen.getByText('FFmpeg exit code 1')).toBeTruthy();
    expect(downloads).toEqual([]);

    await user.click(button('Run & Export'));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    [
      'the engine does not load',
      () => fake.load.mockRejectedValue(new Error('blocked')),
      /engine could not be loaded/,
    ],
    [
      'the memory is full',
      () => fake.exec.mockRejectedValue(new Error('out of memory')),
      /ran out of memory/,
    ],
  ])('says what to do when %s', async (_, fail, advice) => {
    fail();
    const { user } = await openWithVideo();
    await user.click(button('Run & Export'));
    expect(await screen.findByText(advice)).toBeTruthy();
    expect(asksBeforeUnload()).toBe(false);
  });

  it('shows progress while FFmpeg works', async () => {
    const { finish } = await openWhileExporting();
    log('time=00:00:15.00');
    const progress = screen.getByRole('progressbar', { name: 'Processing: 0:15 / 1:00' });
    expect(progress.getAttribute('aria-valuenow')).toBe('25');
    // Screen readers hear the stages, not every second
    expect(screen.getByText('Processing…').getAttribute('role')).toBe('status');
    await finish();
    expect(downloads).toHaveLength(1);
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByText('Processing…')).toBeNull();
  });
});

describe('progress in another language', () => {
  it('is translated', async () => {
    localStorage.setItem(STORAGE_KEYS.common.locale, 'ko-KR');
    const t = koKR.tool.videoStudio;
    let load!: () => void;
    fake.load.mockReturnValue(new Promise<void>((resolve) => (load = resolve)));
    const finish = holdExport();
    const { user, container } = open('/ko-KR/video-studio/');
    fireEvent.change(container.querySelector('input[type=file]')!, {
      target: { files: [videoFile()] },
    });
    await screen.findByText(DETAILS);
    await user.click(button(koKR.common.studio.runExport));
    await waitFor(() => expect(fake.load).toHaveBeenCalled());
    // The progress line and the message for screen readers
    expect(screen.getAllByText(t.loadingEngine)).toHaveLength(2);
    await act(async () => load());
    await waitFor(() => expect(fake.exec).toHaveBeenCalled());
    expect(screen.getAllByText(t.processing)).toHaveLength(2);
    log('time=00:00:15.00');
    expect(screen.getByText('처리 중: 0:15 / 1:00')).toBeTruthy();
    await finish();
  });
});

describe('cancelling an export', () => {
  it('asks first, then stops without a download or an error', async () => {
    const { user } = await openWhileExporting();
    await user.click(button('Stop'));
    await user.click(button('Continue'));
    expect(screen.queryByText('Cancel Processing?')).toBeNull();
    expect(fake.terminate).not.toHaveBeenCalled();

    await user.click(button('Stop'));
    await user.click(button('Cancel Processing'));
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    expect(toast.info).toHaveBeenCalledWith('Video processing was cancelled');
    await waitFor(() => expect(button('Run & Export').disabled).toBe(false));
    expect(downloads).toEqual([]);
    expect(toast.error).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(asksBeforeUnload()).toBe(false);
  });

  it('asks when Escape is pressed', async () => {
    const { user } = await openWhileExporting();
    await user.keyboard('{Escape}');
    expect(screen.getByText('Cancel Processing?')).toBeTruthy();
    expect(fake.terminate).not.toHaveBeenCalled();
  });

  it('withdraws the question when the export ends meanwhile', async () => {
    const { user, finish } = await openWhileExporting();
    await user.click(button('Stop'));
    await finish();
    expect(screen.queryByText('Cancel Processing?')).toBeNull();
    expect(downloads).toHaveLength(1);
  });
});

describe('closing a dialog with Escape', () => {
  // A browser lets React render between the listeners of one key press; jsdom does not
  const flush = () => flushSync(() => {});
  afterEach(() => document.removeEventListener('keydown', flush));

  it.each([
    ['Cancel Processing?', () => fireEvent.click(button('Stop'))],
    ['Leave Page?', () => fireEvent.click(screen.getByText('JSON tool'))],
  ])('closes "%s" and opens nothing else', async (title, openDialog) => {
    await openWhileExporting();
    openDialog();
    expect(screen.getByText(title)).toBeTruthy();
    document.addEventListener('keydown', flush);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByText('Cancel Processing?')).toBeNull();
    expect(screen.queryByText('Leave Page?')).toBeNull();
    expect(fake.terminate).not.toHaveBeenCalled();
  });
});

describe('the Back button during an export', () => {
  async function openAfterHome() {
    const finish = holdExport();
    window.history.replaceState(null, '', '/');
    render(
      <ThemeProvider>
        <BrowserRouter>
          <I18nProvider>
            <Routes>
              <Route path="/" element={<Link to="/video-studio/?from=home">Open tool</Link>} />
              <Route path="/video-studio/" element={<videoStudioTool.Component />} />
            </Routes>
          </I18nProvider>
        </BrowserRouter>
      </ThemeProvider>
    );
    fireEvent.click(screen.getByText('Open tool'));
    choose(videoFile());
    await screen.findByText(DETAILS);
    fireEvent.click(button('Run & Export'));
    await waitFor(() => expect(fake.exec).toHaveBeenCalled());
    window.history.back();
    expect(await screen.findByText('Leave Page?')).toBeTruthy();
    expect(window.location.pathname + window.location.search).toBe('/video-studio/?from=home');
    return finish;
  }

  it('asks first and lets the export finish', async () => {
    const finish = await openAfterHome();
    fireEvent.click(button('Stay on Page'));
    expect(fake.terminate).not.toHaveBeenCalled();
    await finish();
    expect(downloads).toHaveLength(1);
  });

  it('stops the export and goes back once confirmed', async () => {
    await openAfterHome();
    fireEvent.click(button('Leave Page'));
    expect(await screen.findByText('Open tool')).toBeTruthy();
    expect(window.location.pathname).toBe('/');
    expect(fake.terminate).toHaveBeenCalledTimes(1);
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
  /** The header of the panel has the same name as the button in it */
  const extract = () => screen.getAllByRole('button', { name: 'Extract Thumbnail' })[1];
  const openPanel = async () => {
    const view = await openWithVideo();
    await view.user.click(button('Extract Thumbnail'));
    return view;
  };

  it('downloads the frame at the chosen time in the chosen format', async () => {
    const { user, container } = await openPanel();
    await user.click(button('25%'));
    expect(container.querySelector('video')!.currentTime).toBe(15);
    await user.click(button('PNG'));
    await user.click(extract());
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(command()).toBe('-ss 15 -i input.mov -vframes 1 -q:v 2 -y thumbnail.png');
    expect(downloads).toEqual([
      { href: 'blob:2', name: 'holiday_thumbnail_15s.png', blocked: false },
    ]);
    await waitFor(() =>
      expect(toast.success).toHaveBeenLastCalledWith('File downloaded successfully')
    );
  });

  it('takes the end of the video slightly before the last moment', async () => {
    const { user } = await openPanel();
    await user.click(button('End'));
    await user.click(extract());
    await waitFor(() => expect(fake.exec).toHaveBeenCalled());
    const time = Number((fake.exec.mock.lastCall![0] as string[])[1]);
    expect(time).toBeGreaterThan(59);
    expect(time).toBeLessThan(60);
  });

  it('shows why the extraction failed', async () => {
    fake.readFile.mockResolvedValue(new Uint8Array());
    const { user } = await openPanel();
    await user.click(extract());
    expect(await screen.findByText('Failed to extract thumbnail')).toBeTruthy();
    expect(screen.getByText(/no picture at this time/)).toBeTruthy();
    expect(extract().matches(':disabled')).toBe(false);
    expect(downloads).toEqual([]);
  });

  it('shows another error with its technical details', async () => {
    fake.exec.mockResolvedValueOnce(1);
    const { user } = await openPanel();
    await user.click(extract());
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Failed to extract thumbnail'
    );
    await user.click(button('Details'));
    expect(screen.getByText('FFmpeg exit code 1')).toBeTruthy();
  });

  it('says that a video is missing', async () => {
    const { user } = open();
    await user.click(button('Extract Thumbnail'));
    await user.click(extract());
    expect(screen.getByRole('alert').textContent).toBe('Choose a video first.');
    expect(fake.load).not.toHaveBeenCalled();
  });

  it('can be stopped', async () => {
    holdExport();
    const { user } = await openPanel();
    await user.click(extract());
    await waitFor(() => expect(fake.exec).toHaveBeenCalled());
    expect(screen.getByRole('progressbar')).toBeTruthy();
    await user.click(button('Stop'));
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(asksBeforeUnload()).toBe(false);
    expect(downloads).toEqual([]);
  });

  it('does not run together with an export', async () => {
    const { user, finish } = await openWhileExporting();
    await user.click(button('Extract Thumbnail'));
    await user.click(extract());
    expect(toast.error).toHaveBeenCalledWith('Video export is in progress. Wait for it to finish.');
    expect(fake.exec).toHaveBeenCalledTimes(1);
    await finish();
  });

  it('does not allow an export meanwhile', async () => {
    const finish = holdExport();
    const { user } = await openPanel();
    await user.click(extract());
    await waitFor(() => expect(fake.exec).toHaveBeenCalled());
    expect(asksBeforeUnload()).toBe(true);

    await user.click(button('Run & Export'));
    expect(toast.error).toHaveBeenCalledWith(
      'Thumbnail extraction is in progress. Wait for it to finish.'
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
    await user.click(toggle('Trim'));
    await user.click(button('First 30s'));
    await user.click(toggle('Resize'));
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
    expect(screen.getByText(DETAILS)).toBeTruthy();
    expect(toast.success).toHaveBeenLastCalledWith('Reset');
  });

  it('resets to the defaults when no video is loaded', async () => {
    const { user } = open();
    await user.click(toggle('Resize'));
    await user.click(button('480p'));
    expect(saved().resizeWidth).toBe(854);
    await user.click(button(/^Reset pipeline settings/));
    expect(saved()).toEqual(videoStudioTool.defaultState);
  });

  it('selects the whole picture again in the crop step', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle('Crop'));
    type('spinbutton', 'X (px)', '300');
    expect(saved().cropArea).toEqual({ x: 300, y: 0, width: 1620, height: 1080 });
    await user.click(button('Select All'));
    expect(saved()).toMatchObject({
      cropEnabled: true,
      cropArea: { x: 0, y: 0, width: 1920, height: 1080 },
    });
  });

  it('keeps the chosen ratio when a corner of the selection moves', async () => {
    const { user } = await openWithVideo();
    expect(queryButton('Move selection')).toBeNull();
    await user.click(toggle('Crop'));
    await user.click(button(/Free$/));
    await user.click(screen.getByRole('option', { name: '1:1 (Square)' }));
    expect(saved().cropArea).toEqual({ x: 0, y: 0, width: 1080, height: 1080 });
    act(() => button('Bottom right corner of the selection').focus());
    await user.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    const { width, height } = saved().cropArea!;
    expect(width).toBeLessThan(1080);
    expect(width).toBeCloseTo(height, 10);
  });

  it('saves the settings as a preset and brings them back', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle('Resize'));
    await user.click(button('720p (HD)'));
    await user.click(button(/^WebM/));
    await user.click(button('Manage Presets'));
    await user.type(screen.getByPlaceholderText(/Preset name/), 'Small web');
    await user.click(button('Save Preset'));
    expect(within(screen.getByRole('dialog')).getByText(/Resize/)).toBeTruthy();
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
    await user.click(toggle('Resize'));
    await user.click(toggle('Remove Segments'));
    await user.click(button('Add Segment'));
    await user.click(button('480p'));
    await user.click(button(/Share/));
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

  it('opens the picker for a replacement once a video is loaded', async () => {
    const { user } = await openWithVideo();
    const picker = vi.spyOn(screen.getByLabelText(/Change/), 'click');
    await user.keyboard('{Control>}o{/Control}');
    expect(picker).toHaveBeenCalledTimes(1);
  });

  it('resets the pipeline with Ctrl+Shift+R, which browsers report as "R"', async () => {
    const { user } = await openWithVideo();
    await user.click(toggle('Trim'));
    expect(saved().trimEnabled).toBe(true);
    fireEvent.keyDown(document.body, { key: 'R', ctrlKey: true, shiftKey: true });
    expect(saved().trimEnabled).toBe(false);
  });

  it('exports with Ctrl+Enter once a video is loaded', async () => {
    const { user } = open();
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(screen.getByText('Choose a video first.')).toBeTruthy();
    expect(queryButton('Stop')).toBeNull();
    choose(videoFile());
    await screen.findByText(DETAILS);
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(fake.exec).toHaveBeenCalledTimes(1);
  });

  it('does not start a second export with Ctrl+Enter', async () => {
    const { user, finish } = await openWhileExporting();
    await user.keyboard('{Control>}{Enter}{/Control}');
    await finish();
    expect(fake.exec).toHaveBeenCalledTimes(1);
    expect(downloads).toHaveLength(1);
  });

  it('accepts Ctrl+Enter as soon as the previous export is done', async () => {
    let finish!: (exitCode: number) => void;
    fake.exec.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    const { user } = await openWithVideo();
    await user.click(button('Run & Export'));
    await waitFor(() => expect(fake.exec).toHaveBeenCalledOnce());
    const pressed = pressOnceShown(() => queryButton('Run & Export') as HTMLElement | null, {
      key: 'Enter',
      ctrlKey: true,
    });
    finish(0);
    await pressed;
    await waitFor(() => expect(downloads).toHaveLength(2));
    expect(fake.exec).toHaveBeenCalledTimes(2);
  });
});
