import { createRef } from 'react';
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { VideoPreview } from './VideoPreview';

beforeEach(() => {
  // jsdom has no playback: these send what a browser sends
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(
    async function (this: HTMLMediaElement) {
      fireEvent.play(this);
    }
  );
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (
    this: HTMLMediaElement
  ) {
    fireEvent.pause(this);
  });
});

function setup(trimRange: { start: number; end: number } | null = null) {
  const videoRef = createRef<HTMLVideoElement>();
  const { user } = renderApp(
    <VideoPreview
      url="blob:clip"
      duration={60}
      trimRange={trimRange}
      videoRef={videoRef}
    >
      <p>Overlay</p>
    </VideoPreview>
  );
  return { user, video: videoRef.current! };
}
const button = (name: string) => screen.getByRole('button', { name });
const position = () =>
  screen.getByRole<HTMLInputElement>('slider', { name: 'Playback position' });

it('shows the video with its overlay, the position and the length', () => {
  const { video } = setup();
  expect(video.getAttribute('src')).toBe('blob:clip');
  expect(video.parentElement!.contains(screen.getByText('Overlay'))).toBe(true);
  expect(screen.getByText('0:00.00 / 1:00.00')).toBeTruthy();
});

it('starts and pauses with the button and by clicking the picture', async () => {
  const { user, video } = setup();
  await user.click(button('Play'));
  expect(video.play).toHaveBeenCalledTimes(1);
  await user.click(button('Pause'));
  expect(video.pause).toHaveBeenCalledTimes(1);
  await user.click(video);
  expect(video.play).toHaveBeenCalledTimes(2);
  await user.click(video);
  expect(video.pause).toHaveBeenCalledTimes(2);
  expect(button('Play')).toBeTruthy();
});

it.each(['pause', 'ended'] as const)(
  'offers to play again after the video fires %s',
  async (event) => {
    const { user, video } = setup();
    fireEvent.play(video);
    expect(button('Pause')).toBeTruthy();
    fireEvent[event](video);
    await user.click(button('Play'));
    expect(video.play).toHaveBeenCalledTimes(1);
    expect(video.pause).not.toHaveBeenCalled();
  }
);

it('keeps offering to play if the browser refuses it', async () => {
  const { user, video } = setup();
  vi.mocked(video.play).mockRejectedValueOnce(new Error('NotAllowedError'));
  await user.click(button('Play'));
  expect(button('Play')).toBeTruthy();
});

it('mutes and unmutes', async () => {
  const { user, video } = setup();
  await user.click(button('Mute'));
  expect(video.muted).toBe(true);
  await user.click(button('Unmute'));
  expect(video.muted).toBe(false);
  expect(button('Mute')).toBeTruthy();
});

it('seeks with the keyboard and stays inside the video', async () => {
  const { user, video } = setup();
  act(() => position().focus());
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
    expect(position().valueAsNumber, key).toBe(time);
  }
  await user.keyboard('{ArrowRight}');
  expect(position().getAttribute('aria-valuetext')).toBe('0:01.00');
  // Shortcuts of the browser and other keys are left alone
  await user.keyboard('{Alt>}{ArrowLeft}{/Alt}a');
  expect(video.currentTime).toBe(1);
});

it('moves the video while the position is dragged', () => {
  const { video } = setup();
  fireEvent.input(position(), { target: { value: '15' } });
  expect(video.currentTime).toBe(15);
  expect(screen.getByText('0:15.00 / 1:00.00')).toBeTruthy();
  fireEvent.input(position(), { target: { value: '20' } });
  fireEvent.pointerUp(position());
  expect(video.currentTime).toBe(20);
  expect(screen.getByText('0:20.00 / 1:00.00')).toBeTruthy();
});

it('follows the video', () => {
  const { video } = setup();
  video.currentTime = 12.5;
  fireEvent.timeUpdate(video);
  expect(screen.getByText('0:12.50 / 1:00.00')).toBeTruthy();
  expect(position().valueAsNumber).toBe(12.5);
});

it('marks the part that trimming keeps', () => {
  setup({ start: 15, end: 45 });
  const { marginLeft, width } = screen.getByTestId('trim-range').style;
  expect([marginLeft, width]).toEqual(['25%', '50%']);
});

it('marks nothing without trimming', () => {
  setup();
  expect(screen.queryByTestId('trim-range')).toBeNull();
});
