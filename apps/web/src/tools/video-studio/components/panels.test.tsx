import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { enUS } from '@/i18n';
import '@/test/loadTexts';
import { CropPanel, CutPanel, ExportPanel, ResizePanel, ThumbnailPanel, TrimPanel } from '.';

const t = (key: string) =>
  key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], enUS) as string;

const change = (element: Element, value: string | number) =>
  fireEvent.change(element, { target: { value: String(value) } });
const click = (name: string | RegExp, index = 0) =>
  userEvent.click(screen.getAllByRole('button', { name })[index]);
async function enter(input: HTMLElement, text: string, finish = '{Tab}') {
  await userEvent.clear(input);
  await userEvent.type(input, text);
  if (finish) await userEvent.keyboard(finish);
}

describe('TrimPanel', () => {
  function setup(props: Partial<React.ComponentProps<typeof TrimPanel>> = {}) {
    const handlers = { onStartChange: vi.fn(), onEndChange: vi.fn(), onSeekTo: vi.fn() };
    const times = { trimStart: 10, trimEnd: 50, videoDuration: 90, outputDuration: 35 };
    const all = { ...times, t, ...handlers, ...props };
    const view = render(<TrimPanel {...all} />);
    const [start, end] = screen.getAllByRole<HTMLInputElement>('textbox');
    const [startSlider, endSlider] = screen.getAllByRole('slider');
    const update = (next: typeof props) => view.rerender(<TrimPanel {...all} {...next} />);
    return { ...handlers, start, end, startSlider, endSlider, update };
  }

  it('shows the output and the original duration', () => {
    setup();
    expect(screen.getByText('Output Duration').parentElement!.nextSibling!.textContent).toBe(
      '0:35.00'
    );
    expect(screen.getByText('Original Duration: 1:30.00')).toBeTruthy();
  });

  it('applies typed times on blur and on Enter', async () => {
    const { start, end, onStartChange, onEndChange, onSeekTo } = setup();
    await enter(start, '0:12.5');
    expect(onStartChange.mock.calls).toEqual([[12.5]]);
    expect(onSeekTo.mock.calls).toEqual([[12.5]]);
    await enter(end, '1:05', '{Enter}');
    expect(onEndChange.mock.calls).toEqual([[65]]);
  });

  it('restores times that would leave an empty or impossible range', async () => {
    const { start, end, onStartChange, onEndChange } = setup();
    await enter(start, '0:50');
    expect(start.value).toBe('0:10.00');
    await enter(end, '0:10');
    expect(end.value).toBe('0:50.00');
    await enter(end, '1:31');
    expect(end.value).toBe('0:50.00');
    expect(onStartChange).not.toHaveBeenCalled();
    expect(onEndChange).not.toHaveBeenCalled();
  });

  it('restores text that is not a time', async () => {
    const { start, onStartChange } = setup();
    await enter(start, 'abc');
    expect(start.value).toBe('0:10.00');
    expect(onStartChange).not.toHaveBeenCalled();
  });

  it('keeps the exact times when the fields are left unchanged', () => {
    const { start, end, onStartChange, onEndChange } = setup({ trimStart: 2.3456, trimEnd: 50.129 });
    fireEvent.blur(start);
    fireEvent.blur(end);
    expect(onStartChange).not.toHaveBeenCalled();
    expect(onEndChange).not.toHaveBeenCalled();
  });

  it('keeps the sliders from crossing each other', () => {
    const { startSlider, endSlider, onStartChange, onEndChange } = setup();
    change(startSlider, 49);
    change(startSlider, 50);
    expect(onStartChange.mock.calls).toEqual([[49]]);
    change(endSlider, 11);
    change(endSlider, 10);
    expect(onEndChange.mock.calls).toEqual([[11]]);
  });

  it('follows changes made elsewhere', () => {
    const { start, end, update } = setup();
    update({ trimStart: 20, trimEnd: 80 });
    expect([start.value, end.value]).toEqual(['0:20.00', '1:20.00']);
  });

  it('replaces an unfinished text only in the field whose time changes', () => {
    const { start, end, update } = setup();
    change(start, '0:1');
    change(end, '0:4');
    update({ trimEnd: 45 });
    expect([start.value, end.value]).toEqual(['0:1', '0:45.00']);
  });

  it('asks to preview either end', async () => {
    const { onSeekTo } = setup();
    await click('Preview', 0);
    await click('Preview', 1);
    expect(onSeekTo.mock.calls).toEqual([[10], [50]]);
  });

  it.each([
    ['Select All', 90, 0, 90],
    ['First 30s', 90, 0, 30],
    ['Last 30s', 90, 60, 90],
    ['First 30s', 20, 0, 20],
    ['Last 30s', 20, 0, 20],
  ])('%s of a %d s video selects %d to %d', async (name, videoDuration, from, to) => {
    const { onStartChange, onEndChange } = setup({ videoDuration, trimEnd: 15 });
    await click(name);
    expect(onStartChange.mock.calls).toEqual([[from]]);
    expect(onEndChange.mock.calls).toEqual([[to]]);
  });
});

describe('CutPanel', () => {
  const segments = [
    { id: 'a', start: 5, end: 15 },
    { id: 'b', start: 30, end: 32.5 },
  ];
  function setup(cutSegments = segments, videoDuration = 60) {
    const onSegmentsChange = vi.fn();
    const onSeekTo = vi.fn();
    render(<CutPanel {...{ cutSegments, videoDuration, onSegmentsChange, onSeekTo, t }} />);
    return { onSegmentsChange, onSeekTo };
  }

  it('invites to add a segment when there are none', () => {
    setup([]);
    expect(screen.getByText(/No segments added/)).toBeTruthy();
  });

  it.each([
    [60, 10],
    [4, 4],
  ])('adds a segment that fits a %d s video', async (duration, end) => {
    const { onSegmentsChange } = setup(segments, duration);
    await click('Add Segment');
    expect(onSegmentsChange.mock.calls).toEqual([
      [[...segments, { id: expect.any(String), start: 0, end }]],
    ]);
  });

  it('lists the length of each segment', () => {
    setup();
    expect(screen.getByText('(0:10.00)')).toBeTruthy();
    expect(screen.getByText('(0:02.50)')).toBeTruthy();
  });

  it('changes one end of one segment, limited to the video', () => {
    const { onSegmentsChange } = setup();
    change(screen.getAllByPlaceholderText('Start')[1], '0:20');
    expect(onSegmentsChange).toHaveBeenLastCalledWith([
      segments[0],
      { id: 'b', start: 20, end: 32.5 },
    ]);
    change(screen.getAllByPlaceholderText('End')[0], '5:00');
    expect(onSegmentsChange).toHaveBeenLastCalledWith([
      { id: 'a', start: 5, end: 60 },
      segments[1],
    ]);
  });

  describe('while typing', () => {
    function Editor() {
      const [cutSegments, onSegmentsChange] = useState([{ id: 'a', start: 5, end: 15 }]);
      return (
        <>
          <CutPanel {...{ cutSegments, onSegmentsChange, t }} videoDuration={60} onSeekTo={vi.fn()} />
          <output>{JSON.stringify(cutSegments)}</output>
        </>
      );
    }
    const field = (name: string) => screen.getByPlaceholderText<HTMLInputElement>(name);
    const range = () => {
      const [{ start, end }] = JSON.parse(screen.getByRole('status').textContent!);
      return [start, end];
    };

    it('leaves the text alone and formats it afterwards', async () => {
      render(<Editor />);
      await enter(field('End'), '0:20.5', '');
      expect(field('End').value).toBe('0:20.5');
      expect(range()).toEqual([5, 20.5]);
      await userEvent.tab();
      expect(field('End').value).toBe('0:20.50');
    });

    it.each([
      ['Start', '0:50', '0:05.00'],
      ['Start', '0:15', '0:05.00'],
      ['End', '0:04', '0:15.00'],
      ['End', 'abc', '0:15.00'],
    ])('restores the %s time after %s', async (name, text, restored) => {
      render(<Editor />);
      await enter(field(name), text);
      expect(field(name).value).toBe(restored);
      expect(range()).toEqual([5, 15]);
    });
  });

  it('seeks to the edited end on blur', () => {
    const { onSeekTo } = setup();
    fireEvent.blur(screen.getAllByPlaceholderText('Start')[1]);
    fireEvent.blur(screen.getAllByPlaceholderText('End')[1]);
    expect(onSeekTo.mock.calls).toEqual([[30], [32.5]]);
  });

  it('removes only the chosen segment', async () => {
    const { onSegmentsChange } = setup();
    await click('', 0);
    expect(onSegmentsChange.mock.calls).toEqual([[[segments[1]]]]);
  });
});

describe('CropPanel', () => {
  const area = { x: 100, y: 50, width: 800, height: 600 };
  function setup(cropArea: typeof area | null = area) {
    const onCropAreaChange = vi.fn();
    const onResetCrop = vi.fn();
    render(
      <CropPanel
        {...{ cropArea, onCropAreaChange, onResetCrop, t }}
        videoWidth={1920}
        videoHeight={1080}
      />
    );
    const [x, y, width, height] = screen.getAllByRole<HTMLInputElement>('spinbutton');
    return { onCropAreaChange, onResetCrop, x, y, width, height };
  }
  const chooseRatio = async (label: string) => {
    await click(/ Free$/);
    await userEvent.click(screen.getByRole('option', { name: label }));
  };

  it('shows rounded pixel values and the output size', () => {
    const { x, y, width, height } = setup({ x: 1.6, y: 2.2, width: 799.7, height: 600.4 });
    expect([x, y, width, height].map((input) => input.value)).toEqual(['2', '2', '800', '600']);
    expect(screen.getByText('Output Resolution: 800 × 600')).toBeTruthy();
  });

  it.each([
    ['1:1 (Square)', { width: 800, height: 800 }],
    ['4:3', { width: 800, height: 600 }],
    ['16:9', { width: 800, height: 450 }],
  ])('keeps the width when switching to %s', async (label, size) => {
    const { onCropAreaChange } = setup();
    await chooseRatio(label);
    expect(onCropAreaChange.mock.calls).toEqual([[{ ...area, ...size }]]);
  });

  it('keeps the height when a vertical ratio would not fit', async () => {
    const { onCropAreaChange } = setup();
    await chooseRatio('9:16 (Vertical)');
    // 800 px wide would need 1422 px of height; 600 px high needs 337.5 px of width
    expect(onCropAreaChange.mock.calls).toEqual([[{ ...area, width: 337.5, height: 600 }]]);
  });

  it.each([
    ['1:1 (Square)', { x: 0, y: 700, width: 800, height: 300 }, 300, 300],
    ['16:9', { x: 1800, y: 900, width: 400, height: 100 }, 120, 67.5],
    ['4:3', { x: 0, y: 900, width: 1920, height: 500 }, 240, 180],
  ])('keeps a moved area inside the video for %s', async (label, moved, width, height) => {
    const { onCropAreaChange } = setup(moved);
    await chooseRatio(label);
    expect(onCropAreaChange.mock.calls).toEqual([[{ ...moved, width, height }]]);
  });

  it('leaves the area alone for the free ratio', async () => {
    const { onCropAreaChange } = setup();
    await chooseRatio('Free');
    expect(onCropAreaChange).not.toHaveBeenCalled();
  });

  it('applies typed coordinates', () => {
    const { onCropAreaChange, x, y, width, height } = setup();
    change(x, 200);
    change(y, 10);
    change(width, 640);
    change(height, 480);
    expect(onCropAreaChange.mock.calls).toEqual([
      [{ ...area, x: 200 }],
      [{ ...area, y: 10 }],
      [{ ...area, width: 640 }],
      [{ ...area, height: 480 }],
    ]);
  });

  it('keeps the area inside the video', () => {
    const { onCropAreaChange, x, y, width, height } = setup();
    change(x, 1500);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ ...area, x: 1500, width: 420 });
    change(y, 5000);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ ...area, y: 1030, height: 50 });
    change(width, 5000);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ ...area, width: 1820 });
    change(height, 5000);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ ...area, height: 1030 });
    change(x, -20);
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ ...area, x: 0 });
  });

  it('uses the smallest allowed values for emptied fields', () => {
    const { onCropAreaChange, x, y, width, height } = setup();
    for (const input of [x, y, width, height]) change(input, '');
    expect(onCropAreaChange.mock.calls).toEqual([
      [{ ...area, x: 0 }],
      [{ ...area, y: 0 }],
      [{ ...area, width: 50 }],
      [{ ...area, height: 50 }],
    ]);
  });

  it('describes the full frame and ignores edits before a video is loaded', async () => {
    const { onCropAreaChange, x, y, width, height } = setup(null);
    expect([x, y, width, height].map((input) => input.value)).toEqual(['0', '0', '1920', '1080']);
    expect(screen.queryByText(/Output Resolution/)).toBeNull();
    change(x, 5);
    await chooseRatio('16:9');
    expect(onCropAreaChange).not.toHaveBeenCalled();
  });

  it('selects the full frame, frees the ratio, and passes on reset', async () => {
    const { onCropAreaChange, onResetCrop } = setup();
    await chooseRatio('16:9');
    await click('Select All');
    expect(onCropAreaChange).toHaveBeenLastCalledWith({ x: 0, y: 0, width: 1920, height: 1080 });
    expect(screen.getByRole('button', { name: / Free$/ })).toBeTruthy();
    await click('Reset');
    expect(onResetCrop).toHaveBeenCalledTimes(1);
  });
});

describe('ResizePanel', () => {
  function setup(props: Partial<React.ComponentProps<typeof ResizePanel>> = {}) {
    const handlers = {
      onWidthChange: vi.fn(),
      onHeightChange: vi.fn(),
      onLockAspectChange: vi.fn(),
      onModeChange: vi.fn(),
    };
    render(
      <ResizePanel
        width={1920}
        height={1080}
        lockAspect
        mode="contain"
        originalWidth={1920}
        originalHeight={1080}
        t={t}
        {...handlers}
        {...props}
      />
    );
    const [width, height] = screen.getAllByRole('spinbutton');
    return { ...handlers, width, height };
  }

  it('updates the other side while the aspect ratio is locked', () => {
    const { width, height, onWidthChange, onHeightChange } = setup();
    change(width, 1280);
    expect([onWidthChange.mock.lastCall, onHeightChange.mock.lastCall]).toEqual([[1280], [720]]);
    change(height, 360);
    expect([onWidthChange.mock.lastCall, onHeightChange.mock.lastCall]).toEqual([[640], [360]]);
  });

  it('calculates and offers only even sizes', async () => {
    const { width, height, onWidthChange, onHeightChange } = setup({
      width: 853,
      height: 481,
      originalWidth: 853,
      originalHeight: 480,
    });
    change(width, 641);
    // 641 is still being typed; 641 / 853 * 480 = 360.7
    expect([onWidthChange.mock.lastCall, onHeightChange.mock.lastCall]).toEqual([[641], [360]]);
    fireEvent.blur(width);
    fireEvent.blur(height);
    expect([onWidthChange.mock.lastCall, onHeightChange.mock.lastCall]).toEqual([[854], [482]]);
    await click(/^Use original/);
    expect([onWidthChange.mock.lastCall, onHeightChange.mock.lastCall]).toEqual([[854], [480]]);
  });

  it('leaves an even size alone on blur', () => {
    const { width, height, onWidthChange, onHeightChange } = setup();
    fireEvent.blur(width);
    fireEvent.blur(height);
    expect(onWidthChange).not.toHaveBeenCalled();
    expect(onHeightChange).not.toHaveBeenCalled();
  });

  it('changes one side at a time when unlocked', () => {
    const { width, height, onWidthChange, onHeightChange } = setup({ lockAspect: false });
    change(width, 1000);
    expect(onHeightChange).not.toHaveBeenCalled();
    change(height, 500);
    expect(onWidthChange.mock.calls).toEqual([[1000]]);
    expect(onHeightChange.mock.calls).toEqual([[500]]);
  });

  it('never passes on an empty size', () => {
    const { width, height, onWidthChange, onHeightChange } = setup({ lockAspect: false });
    change(width, '');
    change(height, '');
    expect(onWidthChange.mock.calls).toEqual([[1]]);
    expect(onHeightChange.mock.calls).toEqual([[1]]);
  });

  it.each([
    [true, 'Unlock aspect ratio', false],
    [false, 'Lock aspect ratio', true],
  ])('toggles the lock (locked: %s)', async (lockAspect, title, next) => {
    const { onLockAspectChange } = setup({ lockAspect });
    await userEvent.click(screen.getByTitle(title));
    expect(onLockAspectChange.mock.calls).toEqual([[next]]);
  });

  it('applies presets and the original size', async () => {
    const { onWidthChange, onHeightChange } = setup({ originalWidth: 640, originalHeight: 360 });
    await click('720p (HD)');
    await click('Use original (640 × 360)');
    expect(onWidthChange.mock.calls).toEqual([[1280], [640]]);
    expect(onHeightChange.mock.calls).toEqual([[720], [360]]);
  });

  it('explains the current mode and switches to another', async () => {
    const { onModeChange } = setup();
    expect(screen.getByText('Fit within bounds, may have padding/letterbox')).toBeTruthy();
    await click(/ Contain$/);
    await userEvent.click(screen.getByRole('option', { name: 'Stretch' }));
    expect(onModeChange.mock.calls).toEqual([['stretch']]);
  });
});

describe('ExportPanel', () => {
  function setup(props: Partial<React.ComponentProps<typeof ExportPanel>> = {}) {
    const handlers = {
      onFormatChange: vi.fn(),
      onQualityPresetChange: vi.fn(),
      onSuffixChange: vi.fn(),
    };
    render(
      <ExportPanel
        format="mp4"
        qualityPreset="balanced"
        suffix="_small"
        originalFileName="my.holiday.mov"
        t={t}
        {...handlers}
        {...props}
      />
    );
    return handlers;
  }

  it.each([
    ['mp4', 'my.holiday.mov', 'my.holiday_small.mp4'],
    ['webm', 'raw', 'raw_small.webm'],
  ] as const)('previews the %s output name of %s', (format, originalFileName, output) => {
    setup({ format, originalFileName });
    expect(screen.getByText(output)).toBeTruthy();
  });

  it('previews the suffix used when the field is empty', () => {
    setup({ suffix: '' });
    expect(screen.getByText('my.holiday_edited.mp4')).toBeTruthy();
  });

  it('passes on format, quality and suffix choices', async () => {
    const { onFormatChange, onQualityPresetChange, onSuffixChange } = setup();
    await click(/^WebM/);
    await click(/^Fast/);
    await click(/^High Quality/);
    change(screen.getByRole('textbox'), '_v2');
    expect(onFormatChange.mock.calls).toEqual([['webm']]);
    expect(onQualityPresetChange.mock.calls).toEqual([['fast'], ['high']]);
    expect(onSuffixChange.mock.calls).toEqual([['_v2']]);
  });
});

describe('ThumbnailPanel', () => {
  async function setup(props: Partial<React.ComponentProps<typeof ThumbnailPanel>> = {}) {
    const handlers = {
      onTimeChange: vi.fn(),
      onFormatChange: vi.fn(),
      onSeekTo: vi.fn(),
      onExtract: vi.fn(),
    };
    const panel = (next: typeof props = {}) => (
      <ThumbnailPanel
        thumbnailTime={5}
        thumbnailFormat="jpeg"
        videoDuration={80}
        hasVideo
        isExtracting={false}
        t={t}
        {...handlers}
        {...props}
        {...next}
      />
    );
    const { rerender } = render(panel());
    expect(screen.queryByRole('textbox')).toBeNull();
    await click(/^Extract Thumbnail/);
    return {
      ...handlers,
      input: screen.getByRole<HTMLInputElement>('textbox'),
      update: (next: typeof props) => rerender(panel(next)),
    };
  }

  it('keeps unfinished text until the time changes elsewhere', async () => {
    const { input, update } = await setup();
    fireEvent.change(input, { target: { value: '0:1' } });
    update({ thumbnailFormat: 'png' });
    expect(input.value).toBe('0:1');
    update({ thumbnailTime: 12.5 });
    expect(input.value).toBe('0:12.50');
  });

  it('opens and closes from its header', async () => {
    await setup();
    await click(/single frame/);
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('applies a typed time and seeks there', async () => {
    const { input, onTimeChange, onSeekTo } = await setup();
    await enter(input, '1:02.5', '{Enter}');
    expect(onTimeChange.mock.calls).toEqual([[62.5]]);
    expect(onSeekTo.mock.calls).toEqual([[62.5]]);
  });

  it('restores a time after the end of the video', async () => {
    const { input, onTimeChange } = await setup();
    await enter(input, '1:21');
    expect(onTimeChange).not.toHaveBeenCalled();
    expect(input.value).toBe('0:05.00');
  });

  it('restores text that is not a time and keeps the exact time when unchanged', async () => {
    const { input, onTimeChange } = await setup({ thumbnailTime: 2.3456 });
    fireEvent.blur(input);
    await enter(input, 'abc');
    expect(input.value).toBe('0:02.34');
    expect(onTimeChange).not.toHaveBeenCalled();
  });

  it('picks a time with the slider, the start button and the quick choices', async () => {
    const { onTimeChange, onSeekTo } = await setup();
    change(screen.getByRole('slider'), 12);
    await click('Start', 0);
    for (const name of ['25%', '50%', '75%', 'End']) await click(name);
    await click('Start', 1);
    const times = [[12], [0], [20], [40], [60], [80], [0]];
    expect(onTimeChange.mock.calls).toEqual(times);
    expect(onSeekTo.mock.calls).toEqual(times);
  });

  it('passes on the format and starts the extraction', async () => {
    const { onFormatChange, onExtract } = await setup();
    await click('WebP');
    await click('Extract Thumbnail');
    expect(onFormatChange.mock.calls).toEqual([['webp']]);
    expect(onExtract).toHaveBeenCalledTimes(1);
  });

  it('blocks a second extraction while one is running', async () => {
    await setup({ isExtracting: true });
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Extracting...' });
    expect(button.disabled).toBe(true);
  });

  it('disables every control without a video', async () => {
    const { input } = await setup({ hasVideo: false, videoDuration: 0, thumbnailTime: 0 });
    // The explanations stay readable
    const [header, ...controls] = screen
      .getAllByRole<HTMLButtonElement>('button')
      .filter((button) => button.getAttribute('aria-label') !== 'Help');
    expect(controls.length).toBeGreaterThan(5);
    expect(header.disabled).toBe(false);
    expect(controls.every((control) => control.disabled)).toBe(true);
    expect(input.disabled).toBe(true);
    expect(screen.getByRole<HTMLInputElement>('slider').disabled).toBe(true);
  });
});

it.each([
  ['CropPanel', / Free$/],
  ['ResizePanel', / Contain$/],
])('%s locks its dropdown while the step is disabled', (panel, name) => {
  const noop = () => {};
  render(
    panel === 'CropPanel' ? (
      <CropPanel
        cropArea={null}
        videoWidth={10}
        videoHeight={10}
        onCropAreaChange={noop}
        onResetCrop={noop}
        t={t}
        disabled
      />
    ) : (
      <ResizePanel
        width={10}
        height={10}
        lockAspect
        mode="contain"
        originalWidth={10}
        originalHeight={10}
        onWidthChange={noop}
        onHeightChange={noop}
        onLockAspectChange={noop}
        onModeChange={noop}
        t={t}
        disabled
      />
    )
  );
  expect(screen.getByRole<HTMLButtonElement>('button', { name }).disabled).toBe(true);
});
