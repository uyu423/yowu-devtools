import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enUS } from '@/i18n';
import type { CropArea, VideoMetadata } from '../types';
import { VideoPreview } from '.';

const t = (key: string) =>
  key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], enUS) as string;

const metadata: VideoMetadata = {
  fileName: 'clip.mp4',
  fileSize: 100,
  width: 1920,
  height: 1080,
  duration: 60,
  type: 'video/mp4',
};
const area: CropArea = { x: 100, y: 100, width: 800, height: 600 };
const clip = new File(['v'], 'clip.mp4', { type: 'video/mp4' });
const MB = 1024 * 1024;

const rect = (left: number, width: number, height: number) =>
  new DOMRect(left, 0, width, height);

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});

function setup(props: Partial<React.ComponentProps<typeof VideoPreview>> = {}) {
  const onFileSelect = vi.fn();
  const all = {
    videoUrl: 'blob:clip',
    metadata,
    cropArea: null,
    trimRange: null,
    showCropOverlay: false,
    showTrimOverlay: false,
    thumbnailTime: 0,
    onFileSelect,
    t,
    ...props,
  };
  const view = render(<VideoPreview {...all} />);
  return {
    onFileSelect,
    user: userEvent.setup(),
    container: view.container,
    video: view.container.querySelector('video')!,
    timeline: screen.queryByTitle(/^Thumbnail/)?.parentElement as HTMLElement,
    update: (next: typeof props) => view.rerender(<VideoPreview {...all} {...next} />),
  };
}

describe('choosing a file', () => {
  it('accepts a file from the picker', async () => {
    const { user, onFileSelect } = setup({ videoUrl: null, metadata: null });
    await user.upload(screen.getByLabelText(/Drop a video file here/), clip);
    expect(onFileSelect.mock.calls).toEqual([[clip]]);
  });

  it('accepts a dropped video, but no other file', () => {
    const { onFileSelect } = setup({ videoUrl: null });
    const zone = screen.getByText(/Drop a video file here/);
    const text = new File(['x'], 'notes.txt', { type: 'text/plain' });
    fireEvent.drop(zone, { dataTransfer: { files: [text] } });
    fireEvent.drop(zone, { dataTransfer: { files: [] } });
    expect(onFileSelect).not.toHaveBeenCalled();
    fireEvent.drop(zone, { dataTransfer: { files: [clip] } });
    expect(onFileSelect.mock.calls).toEqual([[clip]]);
  });

  it('highlights the drop zone while a file is over it', () => {
    const { container } = setup({ videoUrl: null });
    const zone = container.firstElementChild!;
    const isHighlighted = () => zone.classList.contains('border-accent');
    // Not cancelling dragover would make the browser open the file instead
    expect(fireEvent.dragOver(zone)).toBe(false);
    expect(isHighlighted()).toBe(true);
    fireEvent.dragLeave(zone);
    expect(isHighlighted()).toBe(false);
  });

  it.each([null, 'blob:clip'])('reaches the picker with Tab (video: %s)', async (videoUrl) => {
    const { user } = setup({ videoUrl });
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByLabelText(videoUrl ? enUS.common.changeFile : /Drop a video file here/)
    );
  });

  it('replaces the loaded video, and ignores a dismissed picker', async () => {
    const { user, onFileSelect } = setup();
    const input = screen.getByLabelText(enUS.common.changeFile);
    fireEvent.change(input, { target: { files: [] } });
    expect(onFileSelect).not.toHaveBeenCalled();
    await user.upload(input, clip);
    expect(onFileSelect.mock.calls).toEqual([[clip]]);
  });

  it('replaces the loaded video with a dropped one', () => {
    const { container, onFileSelect } = setup();
    const zone = container.firstElementChild!;
    const hint = () => screen.queryByText(enUS.tool.videoStudio.dropToReplace);
    expect(fireEvent.dragOver(zone)).toBe(false);
    expect(hint()).toBeTruthy();
    // Moving across a child fires dragleave too, and must not make the hint flicker
    const leave = (relatedTarget: Element) =>
      fireEvent(zone, new MouseEvent('dragleave', { bubbles: true, relatedTarget }));
    leave(container.querySelector('video')!);
    expect(hint()).toBeTruthy();
    leave(document.body);
    expect(hint()).toBeNull();

    fireEvent.dragOver(zone);
    fireEvent.drop(zone, { dataTransfer: { files: [clip] } });
    expect(hint()).toBeNull();
    expect(onFileSelect.mock.calls).toEqual([[clip]]);
  });

  it.each([
    ['a large file on a phone', 'iPhone', 301 * MB, true],
    ['a small file on a phone', 'iPhone', 299 * MB, false],
    ['a large file on a computer', 'X11; Linux', 301 * MB, false],
  ])('warns about %s: %s', async (_, userAgent, size, warns) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
    const { user, onFileSelect } = setup();
    const file = new File(['v'], 'big.mp4', { type: 'video/mp4' });
    Object.defineProperty(file, 'size', { value: size });
    await user.upload(screen.getByLabelText(enUS.common.changeFile), file);
    expect(onFileSelect).toHaveBeenCalledWith(file);
    expect(screen.queryByText(/performance issues on mobile/) !== null).toBe(warns);
    if (warns) {
      await user.click(screen.getByRole('button', { name: 'Close' }));
      expect(screen.queryByText(/performance issues on mobile/)).toBeNull();
    }
  });
});

describe('playback', () => {
  it('shows size and duration', () => {
    setup();
    expect(screen.getByText('1920 × 1080 • 1:00.00')).toBeTruthy();
    expect(screen.getByText('0:00.00 / 1:00.00')).toBeTruthy();
  });

  it('starts and pauses with the button and by clicking the picture', async () => {
    const { user, video } = setup();
    await user.click(screen.getByRole('button', { name: 'Play' }));
    expect(video.play).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
    await user.click(video);
    expect(video.pause).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it.each(['pause', 'ended'] as const)(
    'offers play again after the video fires %s',
    async (event) => {
      const { user, video } = setup();
      fireEvent.play(video);
      fireEvent[event](video);
      await user.click(screen.getAllByRole('button')[0]);
      expect(video.play).toHaveBeenCalledTimes(1);
      expect(video.pause).not.toHaveBeenCalled();
    }
  );

  it('mutes and unmutes', async () => {
    const { user, video } = setup();
    await user.click(screen.getByRole('button', { name: 'Mute' }));
    expect(video.muted).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Unmute' }));
    expect(video.muted).toBe(false);
    expect(screen.getByRole('button', { name: 'Mute' })).toBeTruthy();
  });

  it('seeks with the keyboard and stays inside the video', async () => {
    const onSeek = vi.fn();
    const { user, video } = setup({ onSeek });
    const slider = screen.getByRole('slider', { name: 'Playback position' });
    act(() => slider.focus());
    for (const [key, time] of [
      ['{ArrowLeft}', 0],
      ['{ArrowRight}', 1],
      ['{PageUp}', 11],
      ['{ArrowUp}', 12],
      ['{ArrowDown}', 11],
      ['{PageDown}', 1],
      ['{End}', 60],
      ['{PageUp}', 60],
      ['{Home}', 0],
    ] as const) {
      await user.keyboard(key);
      expect(video.currentTime, key).toBe(time);
      expect(slider.getAttribute('aria-valuenow'), key).toBe(String(time));
    }
    await user.keyboard('{ArrowRight}');
    expect(slider.getAttribute('aria-valuetext')).toBe('0:01.00');
    expect(slider.getAttribute('aria-valuemax')).toBe('60');
    // Shortcuts of the browser and other keys are left alone
    onSeek.mockClear();
    await user.keyboard('{Alt>}{ArrowLeft}{/Alt}a');
    expect(onSeek).not.toHaveBeenCalled();
  });

  it('reports and displays the playback position', () => {
    const onTimeUpdate = vi.fn();
    const { video } = setup({ onTimeUpdate });
    video.currentTime = 12.5;
    fireEvent.timeUpdate(video);
    expect(onTimeUpdate.mock.calls).toEqual([[12.5]]);
    expect(screen.getByText('0:12.50 / 1:00.00')).toBeTruthy();
  });

  it('seeks to the clicked position on the timeline', () => {
    const onSeek = vi.fn();
    const { video, timeline } = setup({ onSeek });
    timeline.getBoundingClientRect = () => rect(50, 200, 8);
    fireEvent.click(timeline, { clientX: 100 });
    // 50 px into a 200 px wide timeline of 60 s
    expect(video.currentTime).toBe(15);
    expect(onSeek.mock.calls).toEqual([[15]]);
    expect(screen.getByText('0:15.00 / 1:00.00')).toBeTruthy();
  });

  it('seeks when asked to, also to the same time again', () => {
    const { video, update } = setup();
    update({ seekTo: { time: 20 } });
    expect(video.currentTime).toBe(20);
    video.currentTime = 33;
    update({ seekTo: { time: 20 } });
    expect(video.currentTime).toBe(20);
  });

  it('cannot seek before the duration is known', () => {
    const onSeek = vi.fn();
    const { timeline } = setup({ onSeek, metadata: null });
    timeline.getBoundingClientRect = () => rect(0, 200, 8);
    fireEvent.click(timeline, { clientX: 100 });
    expect(onSeek).not.toHaveBeenCalled();
    expect(screen.getByText('0:00.00 / 0:00.00')).toBeTruthy();
  });

  it('shows the frame chosen for the thumbnail and marks it on the timeline', () => {
    const { video, update } = setup();
    update({ thumbnailTime: 30 });
    expect(video.currentTime).toBe(30);
    expect(screen.getByTitle('Thumbnail: 0:30.00').style.left).toContain('50%');
    update({ thumbnailTime: null });
    expect(screen.queryByTitle(/^Thumbnail/)).toBeNull();
  });
});

describe('trim overlay', () => {
  const parts = (timeline: HTMLElement) =>
    Array.from(timeline.children, (el) => (el as HTMLElement).style);

  it('shades what is trimmed away', () => {
    const { timeline } = setup({ showTrimOverlay: true, trimRange: { start: 15, end: 45 } });
    const [before, after, kept] = parts(timeline);
    expect(before.width).toBe('25%');
    expect(after.width).toBe('25%');
    expect([kept.left, kept.right]).toEqual(['25%', '25%']);
  });

  it('shades nothing before the duration is known', () => {
    const { timeline } = setup({
      metadata: null,
      showTrimOverlay: true,
      trimRange: { start: 15, end: 45 },
    });
    const [before, after] = parts(timeline);
    expect([before.width, after.width]).toEqual(['0%', '0%']);
  });
});

describe('crop overlay', () => {
  function setupCrop(editable = true) {
    const onCropAreaChange = vi.fn();
    const view = setup({
      cropArea: area,
      showCropOverlay: true,
      onCropAreaChange: editable ? onCropAreaChange : undefined,
    });
    // Displayed at half size: 1 px on screen is 2 px of video
    view.video.getBoundingClientRect = () => rect(0, 960, 540);
    const box = screen.getByText('800 × 600').parentElement!;
    const handle = (name: string) => box.querySelector(`.cursor-${name}-resize`)!;
    const drag = (target: Element, x: number, y: number) => {
      onCropAreaChange.mockClear();
      fireEvent.mouseDown(target, { clientX: 300, clientY: 300 });
      fireEvent.mouseMove(window, { clientX: 300 + x, clientY: 300 + y });
      fireEvent.mouseUp(window);
      return onCropAreaChange.mock.calls.map(([next]) => next);
    };
    return { box, handle, drag, onCropAreaChange };
  }

  it('is placed relative to the video size', () => {
    const { box } = setupCrop();
    expect(parseFloat(box.style.left)).toBeCloseTo((100 / 1920) * 100);
    expect(parseFloat(box.style.top)).toBeCloseTo((100 / 1080) * 100);
    expect(parseFloat(box.style.width)).toBeCloseTo((800 / 1920) * 100);
    expect(parseFloat(box.style.height)).toBeCloseTo((600 / 1080) * 100);
  });

  it('moves by the dragged distance and stays inside the video', () => {
    const { box, drag } = setupCrop();
    expect(drag(box, 10, 20)).toEqual([{ ...area, x: 120, y: 140 }]);
    expect(drag(box, 5000, 5000)).toEqual([{ ...area, x: 1120, y: 480 }]);
    expect(drag(box, -5000, -5000)).toEqual([{ ...area, x: 0, y: 0 }]);
  });

  it.each([
    ['nw', { x: 120, y: 120, width: 780, height: 580 }],
    ['ne', { x: 100, y: 120, width: 820, height: 580 }],
    ['sw', { x: 120, y: 100, width: 780, height: 620 }],
    ['se', { x: 100, y: 100, width: 820, height: 620 }],
  ])('resizes from the %s corner, leaving the opposite corner in place', (corner, result) => {
    const { handle, drag } = setupCrop();
    expect(drag(handle(corner), 10, 10)).toEqual([result]);
  });

  it('limits resizing to the video and to 50 pixels', () => {
    const { handle, drag } = setupCrop();
    expect(drag(handle('se'), 5000, 5000)).toEqual([{ ...area, width: 1820, height: 980 }]);
    expect(drag(handle('se'), -5000, -5000)).toEqual([{ ...area, width: 50, height: 50 }]);
    expect(drag(handle('nw'), 5000, 5000)).toEqual([{ x: 850, y: 650, width: 50, height: 50 }]);
    expect(drag(handle('nw'), -5000, -5000)).toEqual([{ x: 0, y: 0, width: 900, height: 700 }]);
  });

  it('stops following the mouse after release', () => {
    const { box, drag, onCropAreaChange } = setupCrop();
    drag(box, 10, 10);
    onCropAreaChange.mockClear();
    fireEvent.mouseMove(window, { clientX: 500, clientY: 500 });
    expect(onCropAreaChange).not.toHaveBeenCalled();
  });

  it('is only informative without a change handler', () => {
    const { box, drag } = setupCrop(false);
    expect(box.querySelector('[class*="-resize"]')).toBeNull();
    expect(drag(box, 10, 10)).toEqual([]);
  });
});
