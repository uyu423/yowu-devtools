import { useState, type ComponentProps } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { ResizeSettings } from './ResizeSettings';

type Props = ComponentProps<typeof ResizeSettings>;
const toEven = (size: number) => Math.max(2, Math.round(size / 2) * 2);

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const enter = (label: string, value: string | number) =>
  fireEvent.change(field(label), { target: { value: String(value) } });

/** Keeps the settings, as a tool does */
function setup(
  settings: Partial<Props['settings']> = {},
  props: Partial<Props> = {}
) {
  const onChange = vi.fn<Props['onChange']>();
  function Example() {
    const [state, setState] = useState<Props['settings']>({
      resizeWidth: 1600,
      resizeHeight: 900,
      resizeLockAspect: true,
      resizeMode: 'contain',
      ...settings,
    });
    return (
      <ResizeSettings
        source={{ width: 1600, height: 900 }}
        max={{ width: 7680, height: 4320 }}
        presets={[{ label: '4K', width: 3840, height: 2160 }]}
        {...props}
        settings={state}
        onChange={(change) => {
          setState((before) => ({ ...before, ...change }));
          onChange(change);
        }}
      />
    );
  }
  return { ...renderApp(<Example />), onChange };
}

describe('size', () => {
  it('keeps the ratio of the picture in one change', () => {
    const { onChange } = setup();
    enter('Width (px)', 800);
    expect(onChange).toHaveBeenLastCalledWith({ resizeWidth: 800, resizeHeight: 450 });
    enter('Height (px)', 100);
    // 177.8 rounded
    expect(onChange).toHaveBeenLastCalledWith({ resizeHeight: 100, resizeWidth: 178 });
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('changes one side only without the lock', async () => {
    const { user, onChange } = setup();
    await user.click(screen.getByRole('checkbox', { name: 'Lock aspect ratio' }));
    expect(onChange).toHaveBeenLastCalledWith({ resizeLockAspect: false });
    enter('Width (px)', 1000);
    expect(onChange).toHaveBeenLastCalledWith({ resizeWidth: 1000 });
    enter('Height (px)', 500);
    expect(onChange).toHaveBeenLastCalledWith({ resizeHeight: 500 });
  });

  it('keeps the other side inside the limits', () => {
    const { onChange } = setup({}, { source: { width: 100, height: 4000 } });
    enter('Width (px)', 1000);
    expect(onChange).toHaveBeenLastCalledWith({ resizeWidth: 1000, resizeHeight: 4320 });
    enter('Height (px)', 10);
    expect(onChange).toHaveBeenLastCalledWith({ resizeHeight: 10, resizeWidth: 1 });
  });

  it('refuses a size outside of the limits', () => {
    const { onChange } = setup();
    for (const value of ['', '0', '7681']) enter('Width (px)', value);
    fireEvent.blur(field('Width (px)'));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a whole number from 1 to 7680.')).toBeTruthy();
  });

  it('is rounded after typing if the result cannot have it', () => {
    const { onChange } = setup(
      { resizeWidth: 852, resizeHeight: 480 },
      { source: { width: 853, height: 480 }, roundSize: toEven }
    );
    expect(field('Width (px)').min).toBe('2');
    enter('Width (px)', 641);
    // 641 may still become 6410; 641 / 853 * 480 = 360.7
    expect(onChange).toHaveBeenLastCalledWith({ resizeWidth: 641, resizeHeight: 360 });
    fireEvent.blur(field('Width (px)'));
    expect(onChange).toHaveBeenLastCalledWith({ resizeWidth: 642, resizeHeight: 360 });
    onChange.mockClear();
    fireEvent.blur(field('Width (px)'));
    fireEvent.blur(field('Height (px)'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('can be a common one or that of the picture', async () => {
    const { user, onChange } = setup({}, { source: { width: 853, height: 480 }, roundSize: toEven });
    await user.click(screen.getByRole('button', { name: '4K' }));
    expect(onChange).toHaveBeenLastCalledWith({ resizeWidth: 3840, resizeHeight: 2160 });
    await user.click(screen.getByRole('button', { name: 'Use original (853 × 480)' }));
    expect(onChange).toHaveBeenLastCalledWith({ resizeWidth: 854, resizeHeight: 480 });
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

it('explains the mode, and shows more options below', async () => {
  const { user, onChange } = setup({}, { children: 'Quality' });
  expect(screen.getByText('Fit within bounds, may have padding/letterbox')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Resize Mode Contain' }));
  await user.click(screen.getByRole('option', { name: 'Stretch' }));
  expect(onChange).toHaveBeenCalledExactlyOnceWith({ resizeMode: 'stretch' });
  expect(screen.getByText('Ignore aspect ratio')).toBeTruthy();
  expect(screen.getByText('Quality')).toBeTruthy();
});
