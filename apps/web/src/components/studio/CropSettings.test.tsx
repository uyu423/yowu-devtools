import { useState, type ComponentProps } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import type { CropArea } from './cropArea';
import { CropSettings } from './CropSettings';

const RATIOS = ['free', '1:1', '4:3', '16:9', '9:16', 'custom'] as const;
type Ratio = (typeof RATIOS)[number];
type Props = Partial<ComponentProps<typeof CropSettings<Ratio>>>;
const AREA: CropArea = { x: 100, y: 50, width: 400, height: 300 };
const LABELS = ['X (px)', 'Y (px)', 'Width (px)', 'Height (px)'];

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const enter = (label: string, value: string | number) =>
  fireEvent.change(field(label), { target: { value: String(value) } });
const values = () => LABELS.map((label) => Number(field(label).value));

/** Keeps the settings, as a tool does */
function setup({ ratio = 'free', customRatio, area = AREA, ...props }: Props = {}) {
  const onChange = vi.fn<ComponentProps<typeof CropSettings<Ratio>>['onChange']>();
  function Example() {
    const [state, setState] = useState({ ratio, customRatio, area });
    return (
      <CropSettings
        ratios={RATIOS}
        source={{ width: 1000, height: 500 }}
        {...props}
        {...state}
        onChange={(change) => {
          setState((before) => ({ ...before, ...change }));
          onChange(change);
        }}
      />
    );
  }
  const view = renderApp(<Example />);
  const chooseRatio = async (name: string) => {
    await view.user.click(screen.getByRole('button', { name: /^Aspect Ratio / }));
    await view.user.click(screen.getByRole('option', { name }));
  };
  return { ...view, onChange, chooseRatio };
}

describe('ratio', () => {
  it.each([
    ['1:1 (Square)', '1:1', { width: 400, height: 400 }],
    ['4:3', '4:3', { width: 400, height: 300 }],
    ['16:9', '16:9', { width: 400, height: 225 }],
    // 400 wide would need 711 of height; 300 high needs 168.75 of width
    ['9:16', '9:16', { width: 168.75, height: 300 }],
  ] as const)('%s changes the selection in the same step', async (label, ratio, size) => {
    const { onChange, chooseRatio } = setup();
    await chooseRatio(label);
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ratio, area: { ...AREA, ...size } });
  });

  it.each([
    ['below', { x: 0, y: 200, width: 400, height: 300 }, { width: 300, height: 300 }],
    ['beside', { x: 900, y: 0, width: 400, height: 50 }, { width: 100, height: 100 }],
  ])('uses only the space %s the selection', async (_side, area, size) => {
    const { onChange, chooseRatio } = setup({ area });
    await chooseRatio('1:1 (Square)');
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ratio: '1:1', area: { ...area, ...size } });
  });

  it('"Free" leaves the selection alone', async () => {
    const { onChange, chooseRatio } = setup({ ratio: '4:3' });
    await chooseRatio('Free');
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ratio: 'free' });
  });

  it('starts from the same selection when several are tried', async () => {
    const { chooseRatio } = setup();
    await chooseRatio('9:16');
    expect(values()).toEqual([100, 50, 169, 300]);
    await chooseRatio('16:9');
    expect(values()).toEqual([100, 50, 400, 225]);
  });

  it('starts from the new selection after it was changed by hand', async () => {
    const { chooseRatio } = setup();
    await chooseRatio('16:9');
    enter('Width (px)', 200);
    await chooseRatio('1:1 (Square)');
    expect(values()).toEqual([100, 50, 200, 200]);
  });

  it('takes two numbers of its own', async () => {
    const { onChange, chooseRatio } = setup({ customRatio: { width: 2, height: 1 } });
    expect(screen.queryByLabelText('Ratio width')).toBeNull();
    await chooseRatio('Custom');
    expect(onChange).toHaveBeenLastCalledWith({ ratio: 'custom', area: { ...AREA, height: 200 } });
    enter('Ratio height', 4);
    expect(onChange).toHaveBeenLastCalledWith({
      customRatio: { width: 2, height: 4 },
      area: { ...AREA, width: 150, height: 300 },
    });
    // "18" typed over "2"; 1:4 on the way there must not shrink the selection for good
    enter('Ratio height', 9);
    enter('Ratio width', 1);
    enter('Ratio width', 18);
    expect(values()).toEqual([100, 50, 400, 200]);
  });

  it('does not use a number outside of the limits', () => {
    const { onChange } = setup({ ratio: 'custom', customRatio: { width: 16, height: 9 } });
    for (const value of ['', '0', '101', '-5']) enter('Ratio width', value);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(field('Ratio width'));
    expect(screen.getByText('Enter a whole number from 1 to 100.')).toBeTruthy();
  });
});

describe('numbers', () => {
  it('are whole pixels', () => {
    setup({ area: { x: 1.6, y: 2.2, width: 33.5, height: 44.4 } });
    expect(values()).toEqual([2, 2, 34, 44]);
  });

  it.each([
    ['X (px)', 120, { x: 120 }],
    ['X (px)', 700, { x: 700, width: 300 }],
    ['Y (px)', 450, { y: 450, height: 50 }],
    ['Width (px)', 900, { width: 900 }],
    ['Height (px)', 50, { height: 50 }],
  ])('%s = %i keeps the selection inside the picture', (label, value, change) => {
    const { onChange } = setup();
    enter(label, value);
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ area: { ...AREA, ...change } });
  });

  it.each([
    ['X (px)', 951, 0, 950],
    ['Y (px)', 451, 0, 450],
    ['Width (px)', 901, 50, 900],
    ['Height (px)', 49, 50, 450],
  ])('%s = %i is refused with the limits', (label, value, min, max) => {
    const { onChange } = setup();
    enter(label, value);
    fireEvent.blur(field(label));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText(`Enter a whole number from ${min} to ${max}.`)).toBeTruthy();
  });

  it('allow the whole of a picture that is smaller than the minimum', () => {
    const { onChange } = setup({
      area: { x: 0, y: 0, width: 30, height: 40 },
      source: { width: 30, height: 40 },
    });
    expect([field('X (px)').max, field('Width (px)').min, field('Height (px)').min]).toEqual([
      '0',
      '30',
      '40',
    ]);
    enter('Width (px)', 20);
    expect(onChange).not.toHaveBeenCalled();
  });
});

it('selects everything and frees the ratio', async () => {
  const { user, onChange } = setup({ ratio: '4:3' });
  await user.click(screen.getByRole('button', { name: 'Select All' }));
  expect(onChange).toHaveBeenCalledExactlyOnceWith({
    ratio: 'free',
    area: { x: 0, y: 0, width: 1000, height: 500 },
  });
});

it('without a picture, only the ratio can be chosen', async () => {
  const { onChange, chooseRatio } = setup({ area: null });
  expect(values()).toEqual([0, 0, 1000, 500]);
  expect(LABELS.every((label) => field(label).disabled)).toBe(true);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Select All' }).disabled).toBe(true);
  await chooseRatio('16:9');
  expect(onChange).toHaveBeenCalledExactlyOnceWith({ ratio: '16:9' });
});
