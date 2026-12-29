import { useEffect, useState } from 'react';
import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { DEFAULT_STATE } from '../state';
import type { CutSegment } from '../types';
import { CutSettings } from './CutSettings';
import { ExportSettings } from './ExportSettings';
import { ThumbnailPanel } from './ThumbnailPanel';
import { TrimSettings } from './TrimSettings';

const click = (name: string | RegExp) =>
  userEvent.click(screen.getByRole('button', { name }));
const field = (name: string) =>
  screen.getByRole<HTMLInputElement>('textbox', { name });
const slider = (name: string) =>
  screen.getByRole<HTMLInputElement>('slider', { name });

async function enter(input: HTMLElement, text: string, finish = '{Tab}') {
  await userEvent.clear(input);
  await userEvent.type(input, text);
  await userEvent.keyboard(finish);
}
const drag = (input: HTMLElement, ...values: number[]) => {
  for (const value of values) {
    fireEvent.input(input, { target: { value: String(value) } });
  }
  fireEvent.pointerUp(input);
};

describe('TrimSettings', () => {
  function setup(initial = { start: 10, end: 50, duration: 90 }) {
    const onChange = vi.fn();
    const onSeek = vi.fn();
    // Changes the times as a preset or a reset does
    let update!: (props: typeof initial) => void;
    function Example() {
      const [props, setProps] = useState(initial);
      useEffect(() => {
        update = setProps;
      }, []);
      return <TrimSettings {...props} onChange={onChange} onSeek={onSeek} />;
    }
    renderApp(<Example />);
    return {
      onChange,
      onSeek,
      start: field('Start Time'),
      end: field('End Time'),
      update: (next: Partial<typeof initial>) => update({ ...initial, ...next }),
    };
  }

  it('applies a typed time and shows it when the field is left, or on Enter', async () => {
    const { start, end, onChange, onSeek } = setup();
    await userEvent.clear(start);
    await userEvent.type(start, '0:12.5');
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onChange.mock.calls).toEqual([[{ trimStart: 12.5 }]]);
    expect(onSeek).toHaveBeenCalledWith(12.5);
    await enter(end, '1:05', '{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({ trimEnd: 65 });
    expect(onSeek).toHaveBeenLastCalledWith(65);
  });

  it.each([
    ['Start Time', '0:50', 'Enter a time from 0:00.00 to 0:49.99.'],
    ['Start Time', 'abc', 'Enter a time from 0:00.00 to 0:49.99.'],
    ['Start Time', '', 'Enter a time from 0:00.00 to 0:49.99.'],
    ['End Time', '0:10', 'Enter a time from 0:10.01 to 1:30.00.'],
    ['End Time', '1:31', 'Enter a time from 0:10.01 to 1:30.00.'],
  ])('keeps the %s "%s" as typed and names the limits', async (name, text, message) => {
    const { onChange } = setup();
    await userEvent.clear(field(name));
    if (text) await userEvent.type(field(name), text);
    await userEvent.tab();
    expect(screen.getByText(message)).toBeTruthy();
    expect(field(name).value).toBe(text);
    expect(field(name).getAttribute('aria-invalid')).toBe('true');
    expect(onChange).not.toHaveBeenCalled();
    // It can be corrected
    await enter(field(name), '0:30');
    expect(screen.queryByText(message)).toBeNull();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('accepts exactly the limits that it names', async () => {
    // 5.13 - 0.01 and 2.3456 + 0.01 have more digits than the texts of the limits
    const { start, end, onChange } = setup({ start: 2.3456, end: 5.13, duration: 9 });
    await enter(start, '0:05.12');
    expect(onChange).toHaveBeenLastCalledWith({ trimStart: 5.12 });
    await enter(end, '0:02.35');
    expect(onChange).toHaveBeenLastCalledWith({ trimEnd: 2.35 });
  });

  it('shows an end of the range when its field gets the focus', async () => {
    const { start, end, onSeek } = setup();
    await userEvent.click(start);
    await userEvent.click(end);
    expect(onSeek.mock.calls).toEqual([[10], [50]]);
  });

  it('keeps the exact times when the texts are left unchanged', async () => {
    const { start, onChange } = setup({ start: 2.3456, end: 50.129, duration: 90 });
    await enter(start, '0:02.34');
    fireEvent.blur(field('End Time'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('writes a dragged time once and shows every step in the preview', () => {
    const { onChange, onSeek } = setup();
    drag(slider('Start Time'), 20, 30);
    expect(onChange.mock.calls).toEqual([[{ trimStart: 30 }]]);
    expect(onSeek.mock.calls).toEqual([[20], [30]]);
  });

  it('keeps the sliders from crossing each other', () => {
    const { onChange } = setup();
    drag(slider('Start Time'), 70);
    expect(onChange).toHaveBeenLastCalledWith({ trimStart: 49.99 });
    drag(slider('End Time'), 5);
    expect(onChange).toHaveBeenLastCalledWith({ trimEnd: 10.01 });
  });

  it('changes a time with the arrow keys', async () => {
    const { onChange } = setup();
    slider('End Time').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith({ trimEnd: 50.1 });
    expect(slider('End Time').getAttribute('aria-valuetext')).toBe('0:50.00');
  });

  it('follows changes made elsewhere, and keeps an unfinished text in the other field', () => {
    const { start, end, update } = setup();
    fireEvent.change(start, { target: { value: '0:1' } });
    fireEvent.change(end, { target: { value: '0:4' } });
    act(() => update({ end: 45 }));
    expect([start.value, end.value]).toEqual(['0:1', '0:45.00']);
  });

  it.each([
    ['Select All', 90, 0, 90],
    ['First 30s', 90, 0, 30],
    ['Last 30s', 90, 60, 90],
    ['First 30s', 20, 0, 20],
    ['Last 30s', 20, 0, 20],
  ])('%s of a %d s video selects %d to %d at once', async (name, duration, from, to) => {
    const { onChange } = setup({ start: 10, end: 15, duration });
    await click(name);
    expect(onChange.mock.calls).toEqual([[{ trimStart: from, trimEnd: to }]]);
  });
});

describe('CutSettings', () => {
  const segments: CutSegment[] = [
    { id: 'a', start: 5, end: 15 },
    { id: 'b', start: 30, end: 32.5 },
  ];
  function setup(initial = segments, duration = 60) {
    const onChange = vi.fn();
    const onSeek = vi.fn();
    function Example() {
      const [current, setCurrent] = useState(initial);
      return (
        <CutSettings
          segments={current}
          duration={duration}
          onSeek={onSeek}
          onChange={(next) => {
            setCurrent(next);
            onChange(next);
          }}
        />
      );
    }
    renderApp(<Example />);
    return { onChange, onSeek };
  }
  const segment = (number: number) =>
    within(screen.getByRole('group', { name: `Segment ${number}` }));
  const time = (number: number, name: string) =>
    segment(number).getByRole<HTMLInputElement>('textbox', { name });

  it('invites to add a segment when there are none', () => {
    setup([]);
    expect(screen.getByText(/No segments added/)).toBeTruthy();
  });

  it.each([
    [60, 10],
    [4, 4],
  ])('adds a segment that fits a %d s video', async (duration, end) => {
    const { onChange } = setup(segments, duration);
    await click('Add Segment');
    expect(onChange.mock.calls).toEqual([
      [[...segments, { id: expect.any(String), start: 0, end }]],
    ]);
  });

  it('lists the length of each segment', () => {
    setup();
    expect(segment(1).getByText('Length: 0:10.00')).toBeTruthy();
    expect(segment(2).getByText('Length: 0:02.50')).toBeTruthy();
  });

  it('changes one end of one segment and shows it in the preview', async () => {
    const { onChange, onSeek } = setup();
    await enter(time(2, 'Start Time'), '0:20');
    expect(onChange.mock.calls).toEqual([
      [[segments[0], { id: 'b', start: 20, end: 32.5 }]],
    ]);
    expect(onSeek).toHaveBeenCalledWith(20);
    await enter(time(1, 'End Time'), '0:20.5', '{Enter}');
    expect(onChange).toHaveBeenLastCalledWith([
      { id: 'a', start: 5, end: 20.5 },
      { id: 'b', start: 20, end: 32.5 },
    ]);
    expect(time(1, 'End Time').value).toBe('0:20.50');
  });

  it.each([
    ['Start Time', '0:50', 'Enter a time from 0:00.00 to 0:14.99.'],
    ['Start Time', '0:15', 'Enter a time from 0:00.00 to 0:14.99.'],
    ['End Time', '0:04', 'Enter a time from 0:05.01 to 1:00.00.'],
    ['End Time', '5:00', 'Enter a time from 0:05.01 to 1:00.00.'],
    ['End Time', 'abc', 'Enter a time from 0:05.01 to 1:00.00.'],
  ])('refuses the %s %s', async (name, text, message) => {
    const { onChange } = setup();
    await enter(time(1, name), text);
    expect(segment(1).getByText(message)).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('removes only the chosen segment and keeps the focus nearby', async () => {
    const { onChange } = setup();
    await click('Remove segment 1');
    expect(onChange.mock.calls).toEqual([[[segments[1]]]]);
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Add Segment' })
    );
  });
});

describe('ExportSettings', () => {
  function setup(
    settings: Partial<typeof DEFAULT_STATE> = {},
    fileName = 'my.holiday.mov'
  ) {
    const onChange = vi.fn();
    renderApp(
      <ExportSettings
        settings={{ ...DEFAULT_STATE, exportSuffix: '_small', ...settings }}
        fileName={fileName}
        duration={90}
        outputDuration={35}
        onChange={onChange}
      />
    );
    return { onChange };
  }

  it.each([
    ['mp4', 'my.holiday.mov', 'my.holiday_small.mp4'],
    ['webm', 'raw', 'raw_small.webm'],
  ] as const)('previews the %s output name of %s', (exportFormat, name, output) => {
    setup({ exportFormat }, name);
    expect(screen.getByText(output)).toBeTruthy();
  });

  it('previews the suffix used when the field is empty', () => {
    setup({ exportSuffix: '' });
    expect(screen.getByText('my.holiday_edited.mp4')).toBeTruthy();
  });

  it('shows the output and the original duration', () => {
    setup();
    const after = (text: string) =>
      screen.getByText(text).nextElementSibling!.textContent;
    expect(after('Output Duration')).toBe('0:35.00');
    expect(after('Original Duration')).toBe('1:30.00');
  });

  it('marks the choices, explains the quality and passes on others', async () => {
    const { onChange } = setup();
    const isChosen = (name: string) =>
      screen.getByRole('button', { name }).getAttribute('aria-pressed');
    expect(['MP4 (H.264)', 'WebM (VP8)', 'Balanced'].map(isChosen)).toEqual([
      'true',
      'false',
      'true',
    ]);
    expect(screen.getByText('Good balance of speed and quality')).toBeTruthy();
    await click('WebM (VP8)');
    await click('Fast');
    await click('High Quality');
    fireEvent.change(field('File Name Suffix'), { target: { value: '_v2' } });
    expect(onChange.mock.calls).toEqual([
      [{ exportFormat: 'webm' }],
      [{ qualityPreset: 'fast' }],
      [{ qualityPreset: 'high' }],
      [{ exportSuffix: '_v2' }],
    ]);
  });
});

describe('ThumbnailPanel', () => {
  type Props = React.ComponentProps<typeof ThumbnailPanel>;
  async function setup(props: Partial<Props> = {}) {
    const handlers = {
      onChange: vi.fn(),
      onSeek: vi.fn(),
      onExtract: vi.fn(),
      onStop: vi.fn(),
    };
    renderApp(
      <ThumbnailPanel
        settings={{ thumbnailTime: 5, thumbnailFormat: 'jpeg' }}
        duration={80}
        progress={null}
        error={null}
        {...handlers}
        {...props}
      />
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    await click('Extract Thumbnail');
    return handlers;
  }
  // The header of the panel has the same name
  const extract = () =>
    screen.getAllByRole('button', { name: 'Extract Thumbnail' })[1];

  it('opens and closes from its header', async () => {
    await setup();
    expect(field('Extract at').value).toBe('0:05.00');
    await userEvent.click(
      screen.getAllByRole('button', { name: 'Extract Thumbnail' })[0]
    );
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('applies a typed time and shows it in the preview', async () => {
    const { onChange, onSeek } = await setup();
    await enter(field('Extract at'), '1:02.5', '{Enter}');
    expect(onChange.mock.calls).toEqual([[{ thumbnailTime: 62.5 }]]);
    expect(onSeek).toHaveBeenLastCalledWith(62.5);
  });

  it('refuses a time after the end of the video', async () => {
    const { onChange } = await setup();
    await enter(field('Extract at'), '1:21');
    expect(onChange).not.toHaveBeenCalled();
    expect(
      screen.getByText('Enter a time from 0:00.00 to 1:20.00.')
    ).toBeTruthy();
  });

  it('picks a time with the slider and the quick choices', async () => {
    const { onChange, onSeek } = await setup();
    drag(slider('Extract at'), 12);
    for (const name of ['Start', '25%', '50%', '75%', 'End']) await click(name);
    const times = [12, 0, 20, 40, 60, 80];
    expect(onChange.mock.calls).toEqual(
      times.map((thumbnailTime) => [{ thumbnailTime }])
    );
    expect(onSeek.mock.calls).toEqual(times.map((time) => [time]));
  });

  it('passes on the format and starts the extraction', async () => {
    const { onChange, onExtract } = await setup();
    await click('WebP');
    await userEvent.click(extract());
    expect(onChange.mock.calls).toEqual([[{ thumbnailFormat: 'webp' }]]);
    expect(onExtract).toHaveBeenCalledTimes(1);
  });

  it('shows the progress and can only be stopped while it runs', async () => {
    const { onStop, onExtract } = await setup({
      progress: { label: 'Working', value: 42 },
    });
    expect(
      screen
        .getByRole('progressbar', { name: 'Working' })
        .getAttribute('aria-valuenow')
    ).toBe('42');
    await click('Stop');
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(onExtract).not.toHaveBeenCalled();
  });

  it('has no time to choose without a video, but explains what is missing', async () => {
    const { onExtract } = await setup({
      duration: null,
      settings: { thumbnailTime: 0, thumbnailFormat: 'jpeg' },
      error: 'Choose a video first.',
    });
    expect(field('Extract at').disabled).toBe(true);
    expect(slider('Extract at').disabled).toBe(true);
    for (const name of ['Start', '25%', 'End']) {
      expect(
        screen.getByRole<HTMLButtonElement>('button', { name }).disabled
      ).toBe(true);
    }
    expect(screen.getByText('Choose a video first.')).toBeTruthy();
    await userEvent.click(extract());
    expect(onExtract).toHaveBeenCalledTimes(1);
  });
});
