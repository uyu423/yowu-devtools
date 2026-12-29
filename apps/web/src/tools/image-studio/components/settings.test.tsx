import type { ComponentProps } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { ExportSettings } from './ExportSettings';
import { RotateSettings } from './RotateSettings';

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

describe('RotateSettings', () => {
  function setup(settings: Partial<ComponentProps<typeof RotateSettings>['settings']> = {}) {
    const onChange = vi.fn();
    const { user } = renderApp(
      <RotateSettings
        settings={{ rotation: 0, flipHorizontal: false, flipVertical: false, ...settings }}
        onChange={onChange}
      />
    );
    return { onChange, user };
  }

  it.each([
    [0, 270, 90],
    [90, 0, 180],
    [270, 180, 0],
  ] as const)('turns left and right from %i°', async (rotation, left, right) => {
    const { user, onChange } = setup({ rotation });
    expect(button(`${rotation}°`).getAttribute('aria-pressed')).toBe('true');
    await user.click(button('Rotate 90° left'));
    await user.click(button('Rotate 90° right'));
    expect(onChange.mock.calls).toEqual([[{ rotation: left }], [{ rotation: right }]]);
  });

  it('sets an angle directly, flips and resets', async () => {
    const { user, onChange } = setup({ flipVertical: true });
    await user.click(button('180°'));
    await user.click(screen.getByRole('checkbox', { name: 'Horizontal' }));
    await user.click(screen.getByRole('checkbox', { name: 'Vertical', checked: true }));
    await user.click(button('Reset Transform'));
    expect(onChange.mock.calls).toEqual([
      [{ rotation: 180 }],
      [{ flipHorizontal: true }],
      [{ flipVertical: false }],
      [{ rotation: 0, flipHorizontal: false, flipVertical: false }],
    ]);
  });
});

describe('ExportSettings', () => {
  function setup({
    formats = ['png', 'jpeg', 'webp'],
    ...settings
  }: Partial<ComponentProps<typeof ExportSettings>['settings']> & {
    formats?: ComponentProps<typeof ExportSettings>['formats'];
  } = {}) {
    const onChange = vi.fn();
    const { user } = renderApp(
      <ExportSettings
        settings={{ exportFormat: 'png', exportQuality: 85, exportSuffix: '_small', ...settings }}
        formats={formats}
        fileName="photo.png"
        onChange={onChange}
      />
    );
    return { onChange, user };
  }

  it('shows the name of the result, also for an empty suffix', () => {
    setup({ exportFormat: 'webp' });
    expect(screen.getByText('photo_small.webp')).toBeTruthy();
    setup({ exportSuffix: '' });
    expect(screen.getByText('photo_edited.png')).toBeTruthy();
  });

  it('offers the quality for JPEG and WebP only', () => {
    setup();
    expect(screen.queryByRole('slider')).toBeNull();
    const { onChange } = setup({ exportFormat: 'jpeg' });
    const slider = screen.getByRole<HTMLInputElement>('slider', { name: 'Quality' });
    expect([slider.value, slider.min, slider.max]).toEqual(['85', '1', '100']);
    expect(slider.getAttribute('aria-valuetext')).toBe('85%');
    fireEvent.input(slider, { target: { value: '50' } });
    fireEvent.input(slider, { target: { value: '40' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(slider);
    expect(onChange.mock.calls).toEqual([[{ exportQuality: 40 }]]);
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Quality' }), {
      target: { value: '70' },
    });
    expect(onChange).toHaveBeenLastCalledWith({ exportQuality: 70 });
  });

  it('explains and blocks a format the browser cannot write', async () => {
    const { user, onChange } = setup({ formats: ['png', 'jpeg'] });
    expect(screen.getByText('WebP export is not supported by your browser')).toBeTruthy();
    await user.click(button('WebP'));
    expect(onChange).not.toHaveBeenCalled();
    await user.click(button('JPEG'));
    expect(onChange).toHaveBeenCalledWith({ exportFormat: 'jpeg' });
  });

  it('reports a changed suffix', () => {
    const { onChange } = setup();
    fireEvent.change(screen.getByRole('textbox', { name: 'File Name Suffix' }), {
      target: { value: '-새' },
    });
    expect(onChange).toHaveBeenCalledWith({ exportSuffix: '-새' });
  });
});
