import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_STATE } from '../constants';
import type { CropArea } from '../types';
import { CropPanel, ExportPanel, PipelinePanel, ResizePanel, RotatePanel } from '.';

const t = (key: string) => key.replace('tool.imageStudio.', '');

/** The number field below a caption */
const field = (caption: string) =>
  screen.getByText(caption, { selector: 'label' }).parentElement!.querySelector('input')!;
const enter = (caption: string, value: string) =>
  fireEvent.change(field(caption), { target: { value } });

describe('CropPanel', () => {
  function setup(props: Partial<ComponentProps<typeof CropPanel>> = {}) {
    const handlers = {
      onAspectRatioChange: vi.fn(),
      onCustomRatioChange: vi.fn(),
      onCropAreaChange: vi.fn(),
      onResetCrop: vi.fn(),
    };
    render(
      <CropPanel
        aspectRatio="free"
        customRatio={{ width: 16, height: 9 }}
        cropArea={{ x: 100, y: 50, width: 400, height: 300 }}
        imageWidth={1000}
        imageHeight={500}
        t={t}
        {...handlers}
        {...props}
      />
    );
    return { ...handlers, user: userEvent.setup() };
  }
  async function chooseRatio(user: ReturnType<typeof userEvent.setup>, name: string) {
    await user.click(screen.getByRole('button', { name: 'crop.aspectRatio Free' }));
    await user.click(screen.getByRole('option', { name }));
  }

  it('keeps the width and adapts the height to a new ratio', async () => {
    const { user, onAspectRatioChange, onCropAreaChange } = setup();
    await chooseRatio(user, '16:9 (Widescreen)');
    expect(onAspectRatioChange).toHaveBeenCalledWith('16:9');
    expect(onCropAreaChange).toHaveBeenCalledWith({ x: 100, y: 50, width: 400, height: 225 });
  });

  it('keeps the height instead when the new height would not fit the image', async () => {
    const { user, onCropAreaChange } = setup({
      cropArea: { x: 0, y: 0, width: 1000, height: 500 },
    });
    await chooseRatio(user, '1:1 (Square)');
    expect(onCropAreaChange).toHaveBeenCalledWith({ x: 0, y: 0, width: 500, height: 500 });
  });

  it('changes only the ratio when nothing is selected yet', async () => {
    const { user, onAspectRatioChange, onCropAreaChange } = setup({ cropArea: null });
    await chooseRatio(user, '4:3');
    enter('X', '20');
    expect(onAspectRatioChange).toHaveBeenCalledWith('4:3');
    expect(onCropAreaChange).not.toHaveBeenCalled();
    expect([field('X').value, field('crop.width').value]).toEqual(['0', '1000']);
  });

  it.each([
    ['X', '120', { x: 120, y: 50, width: 400, height: 300 }],
    ['X', '-5', { x: 0, y: 50, width: 400, height: 300 }],
    ['Y', '', { x: 100, y: 0, width: 400, height: 300 }],
    ['X', '700', { x: 700, y: 50, width: 300, height: 300 }],
    ['Y', '9999', { x: 100, y: 450, width: 400, height: 50 }],
    ['crop.width', '5000', { x: 100, y: 50, width: 900, height: 300 }],
    ['crop.height', '460', { x: 100, y: 50, width: 400, height: 450 }],
    ['crop.width', '', { x: 100, y: 50, width: 50, height: 300 }],
    ['crop.height', '', { x: 100, y: 50, width: 400, height: 50 }],
  ])('keeps the selection inside the image after %s = "%s"', (caption, value, expected) => {
    const { onCropAreaChange } = setup();
    enter(caption, value);
    expect(onCropAreaChange).toHaveBeenCalledWith(expected);
  });

  it('shows whole pixels', () => {
    setup({ cropArea: { x: 1.6, y: 2.2, width: 33.5, height: 44.4 } });
    expect(
      ['X', 'Y', 'crop.width', 'crop.height'].map((caption) => field(caption).value)
    ).toEqual(['2', '2', '34', '44']);
  });

  it('edits the custom ratio, falling back to 1 for blank fields', () => {
    const { onCustomRatioChange } = setup({ aspectRatio: 'custom' });
    fireEvent.change(screen.getByDisplayValue('16'), { target: { value: '21' } });
    expect(onCustomRatioChange).toHaveBeenLastCalledWith({ width: 21, height: 9 });
    fireEvent.change(screen.getByDisplayValue('16'), { target: { value: '' } });
    expect(onCustomRatioChange).toHaveBeenLastCalledWith({ width: 1, height: 9 });
    fireEvent.change(screen.getByDisplayValue('9'), { target: { value: '10' } });
    expect(onCustomRatioChange).toHaveBeenLastCalledWith({ width: 16, height: 10 });
    fireEvent.change(screen.getByDisplayValue('9'), { target: { value: '' } });
    expect(onCustomRatioChange).toHaveBeenLastCalledWith({ width: 16, height: 1 });
  });

  it.each([
    // 300 px of height are left below y = 200
    ['the space below the selection', { x: 0, y: 200, width: 400, height: 300 }, { width: 300, height: 300 }],
    ['the space beside the selection', { x: 900, y: 0, width: 400, height: 50 }, { width: 100, height: 100 }],
  ])('fits a new ratio into %s', async (_label, cropArea, size) => {
    const { user, onCropAreaChange } = setup({ cropArea });
    await chooseRatio(user, '1:1 (Square)');
    expect(onCropAreaChange).toHaveBeenCalledWith({ ...cropArea, ...size });
  });

  it('applies the custom ratio when it is chosen', async () => {
    const { user, onCropAreaChange } = setup({ customRatio: { width: 2, height: 1 } });
    await chooseRatio(user, 'Custom');
    expect(onCropAreaChange).toHaveBeenCalledWith({ x: 100, y: 50, width: 400, height: 200 });
  });

  it('applies the custom ratio while it is typed, starting from the same selection', () => {
    function Harness() {
      const [area, setArea] = useState<CropArea>({ x: 0, y: 0, width: 400, height: 300 });
      const [ratio, setRatio] = useState({ width: 16, height: 9 });
      return (
        <CropPanel
          aspectRatio="custom"
          customRatio={ratio}
          cropArea={area}
          imageWidth={1000}
          imageHeight={500}
          onAspectRatioChange={() => {}}
          onCustomRatioChange={setRatio}
          onCropAreaChange={setArea}
          onResetCrop={() => {}}
          t={t}
        />
      );
    }
    render(<Harness />);
    const size = () => [field('crop.width').value, field('crop.height').value];
    // "18" typed over "16"; 1:9 on the way there needs a much narrower selection
    fireEvent.change(screen.getByDisplayValue('16'), { target: { value: '1' } });
    expect(size()).toEqual(['33', '300']);
    fireEvent.change(screen.getByDisplayValue('1'), { target: { value: '18' } });
    expect(size()).toEqual(['400', '200']);
  });

  it('does not accept a negative ratio', () => {
    const { onCustomRatioChange } = setup({ aspectRatio: 'custom' });
    fireEvent.change(screen.getByDisplayValue('16'), { target: { value: '-5' } });
    expect(onCustomRatioChange).toHaveBeenLastCalledWith({ width: 1, height: 9 });
  });

  it.each([
    ['X', '5', { x: 0, y: 0, width: 30, height: 40 }],
    ['Y', '5', { x: 0, y: 0, width: 30, height: 40 }],
    ['crop.width', '20', { x: 0, y: 0, width: 20, height: 40 }],
    ['crop.width', '-3', { x: 0, y: 0, width: 1, height: 40 }],
  ])('stays inside an image smaller than the minimum after %s = %s', (caption, value, expected) => {
    const { onCropAreaChange } = setup({
      cropArea: { x: 0, y: 0, width: 30, height: 40 },
      imageWidth: 30,
      imageHeight: 40,
    });
    enter(caption, value);
    expect(onCropAreaChange).toHaveBeenCalledWith(expected);
    expect(Number(field('X').max)).toBe(0);
  });

  it('selects the whole image and resets', async () => {
    const { user, onCropAreaChange, onResetCrop } = setup();
    await user.click(screen.getByRole('button', { name: 'crop.selectAll' }));
    expect(onCropAreaChange).toHaveBeenCalledWith({ x: 0, y: 0, width: 1000, height: 500 });
    await user.click(screen.getByRole('button', { name: 'common.reset' }));
    expect(onResetCrop).toHaveBeenCalledOnce();
  });

  it('does not open the ratio list while disabled', () => {
    setup({ disabled: true });
    fireEvent.click(screen.getByRole('button', { name: 'crop.aspectRatio Free' }));
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

describe('ResizePanel', () => {
  function setup(props: Partial<ComponentProps<typeof ResizePanel>> = {}) {
    const handlers = {
      onWidthChange: vi.fn(),
      onHeightChange: vi.fn(),
      onLockAspectChange: vi.fn(),
      onModeChange: vi.fn(),
      onQualityChange: vi.fn(),
    };
    render(
      <ResizePanel
        width={1600}
        height={900}
        lockAspect
        mode="contain"
        quality="high"
        originalWidth={1600}
        originalHeight={900}
        t={t}
        {...handlers}
        {...props}
      />
    );
    return { ...handlers, user: userEvent.setup() };
  }

  it('keeps the original ratio while the lock is on', () => {
    const { onWidthChange, onHeightChange } = setup();
    enter('resize.width', '800');
    expect(onWidthChange).toHaveBeenLastCalledWith(800);
    expect(onHeightChange).toHaveBeenLastCalledWith(450);

    enter('resize.height', '100');
    expect(onHeightChange).toHaveBeenLastCalledWith(100);
    expect(onWidthChange).toHaveBeenLastCalledWith(178); // 177.8 rounded
  });

  it('changes one side only while the lock is off', () => {
    const { onWidthChange, onHeightChange } = setup({ lockAspect: false });
    enter('resize.width', '');
    expect(onWidthChange).toHaveBeenLastCalledWith(1);
    expect(onHeightChange).not.toHaveBeenCalled();

    enter('resize.height', '');
    expect(onHeightChange).toHaveBeenLastCalledWith(1);
    expect(onWidthChange).toHaveBeenCalledOnce();
  });

  it.each([
    [true, 'resize.unlockAspect', false],
    [false, 'resize.lockAspect', true],
  ])('toggles the lock (locked: %s)', async (lockAspect, title, next) => {
    const { user, onLockAspectChange } = setup({ lockAspect });
    await user.click(screen.getByTitle(title));
    expect(onLockAspectChange).toHaveBeenCalledWith(next);
  });

  it('applies a preset size and the original size', async () => {
    const { user, onWidthChange, onHeightChange } = setup({ width: 1024, height: 1024 });
    await user.click(screen.getByRole('button', { name: /4K/ }));
    expect([onWidthChange.mock.lastCall, onHeightChange.mock.lastCall]).toEqual([[3840], [2160]]);
    await user.click(screen.getByRole('button', { name: /useOriginal.*1600 × 900/ }));
    expect([onWidthChange.mock.lastCall, onHeightChange.mock.lastCall]).toEqual([[1600], [900]]);
  });

  it('describes the mode and lets the user change mode and quality', async () => {
    const { user, onModeChange, onQualityChange } = setup();
    expect(screen.getByText('common.resizeMode.containDesc')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'resize.mode common.resizeMode.contain' }));
    await user.click(screen.getByRole('option', { name: 'common.resizeMode.cover' }));
    expect(onModeChange).toHaveBeenCalledWith('cover');
    await user.click(screen.getByRole('button', { name: 'common.quality.low' }));
    expect(onQualityChange).toHaveBeenCalledWith('low');
  });
});

describe('RotatePanel', () => {
  function setup(props: Partial<ComponentProps<typeof RotatePanel>> = {}) {
    const handlers = {
      onRotationChange: vi.fn(),
      onFlipHorizontalChange: vi.fn(),
      onFlipVerticalChange: vi.fn(),
      onResetTransform: vi.fn(),
    };
    render(
      <RotatePanel
        rotation={0}
        flipHorizontal={false}
        flipVertical={false}
        t={t}
        {...handlers}
        {...props}
      />
    );
    return { ...handlers, user: userEvent.setup() };
  }

  it.each([
    [0, 270, 90],
    [90, 0, 180],
    [270, 180, 0],
  ] as const)('turns left and right from %i°', async (rotation, left, right) => {
    const { user, onRotationChange } = setup({ rotation });
    await user.click(screen.getByTitle('rotate.rotateLeft'));
    await user.click(screen.getByTitle('rotate.rotateRight'));
    expect(onRotationChange.mock.calls).toEqual([[left], [right]]);
  });

  it('sets an angle directly and toggles each flip', async () => {
    const { user, ...handlers } = setup({ flipVertical: true });
    await user.click(screen.getByRole('button', { name: '180°' }));
    expect(handlers.onRotationChange).toHaveBeenCalledWith(180);
    await user.click(screen.getByRole('button', { name: 'rotate.horizontal' }));
    expect(handlers.onFlipHorizontalChange).toHaveBeenCalledWith(true);
    await user.click(screen.getByRole('button', { name: 'rotate.vertical' }));
    expect(handlers.onFlipVerticalChange).toHaveBeenCalledWith(false);
    await user.click(screen.getByRole('button', { name: 'rotate.resetTransform' }));
    expect(handlers.onResetTransform).toHaveBeenCalledOnce();
  });
});

describe('ExportPanel', () => {
  function setup(props: Partial<ComponentProps<typeof ExportPanel>> = {}) {
    const handlers = {
      onFormatChange: vi.fn(),
      onQualityChange: vi.fn(),
      onSuffixChange: vi.fn(),
    };
    render(
      <ExportPanel
        format="png"
        quality={85}
        suffix="_small"
        originalFileName="photo.png"
        supportedFormats={new Set(['png', 'jpeg', 'webp'])}
        t={t}
        {...handlers}
        {...props}
      />
    );
    return { ...handlers, user: userEvent.setup() };
  }

  it.each([
    ['여행.v2.png', 'jpeg', '여행.v2_small.jpg'],
    ['photo', 'webp', 'photo_small.webp'],
    ['.png', 'png', 'image_small.png'],
  ] as const)('names the output of %s as %s', (originalFileName, format, expected) => {
    setup({ originalFileName, format });
    expect(screen.getByText(expected)).toBeTruthy();
  });

  it('shows the default suffix that an empty field stands for', () => {
    setup({ suffix: '' });
    expect(screen.getByText('photo_edited.png')).toBeTruthy();
  });

  it('offers the quality slider for lossy formats only', () => {
    const { onQualityChange } = setup({ format: 'jpeg' });
    expect(screen.getByText(/85%/)).toBeTruthy();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '40' } });
    expect(onQualityChange).toHaveBeenCalledWith(40);
  });

  it('hides the quality slider for PNG', () => {
    setup();
    expect(screen.queryByRole('slider')).toBeNull();
  });

  it('explains and blocks a format the browser cannot write', async () => {
    const { user, onFormatChange } = setup({ supportedFormats: new Set(['png', 'jpeg']) });
    expect(screen.getByText('export.webpNotSupported')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'WebP' }));
    expect(onFormatChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'JPEG' }));
    expect(onFormatChange).toHaveBeenCalledWith('jpeg');
  });

  it('reports suffix edits', () => {
    const { onSuffixChange } = setup();
    fireEvent.change(screen.getByPlaceholderText('_edited'), { target: { value: '-새' } });
    expect(onSuffixChange).toHaveBeenCalledWith('-새');
  });
});

describe('PipelinePanel', () => {
  function setup(props: Partial<ComponentProps<typeof PipelinePanel>> = {}) {
    const handlers = {
      onToggleStep: vi.fn(),
      onResetPipeline: vi.fn(),
      onExport: vi.fn(),
      onCopyToClipboard: vi.fn(),
      onOpenPresets: vi.fn(),
    };
    const view = render(
      <PipelinePanel
        state={{ ...DEFAULT_STATE, cropEnabled: true, rotateEnabled: true }}
        hasImage
        isProcessing={false}
        t={t}
        {...handlers}
        {...props}
      >
        <p data-step="crop">crop settings</p>
        <p data-step="resize">resize settings</p>
      </PipelinePanel>
    );
    return { ...handlers, ...view, user: userEvent.setup() };
  }
  const download = () =>
    screen.getByRole<HTMLButtonElement>('button', { name: /^common\.(download|processing)$/ });

  it('lists the steps in processing order and counts the active ones', () => {
    setup();
    expect(screen.getAllByText(/^(crop|rotate|resize|export)\.title$/).map((e) => e.textContent))
      .toEqual(['crop.title', 'rotate.title', 'resize.title', 'export.title']);
    expect(screen.getByText('2 stepsEnabled')).toBeTruthy();
  });

  it('collapses one step and opens it again', async () => {
    const { user } = setup();
    await user.click(screen.getByText('crop.title'));
    expect(screen.queryByText('crop settings')).toBeNull();
    expect(screen.getByText('resize settings')).toBeTruthy();
    await user.click(screen.getByText('crop.title'));
    expect(screen.getByText('crop settings')).toBeTruthy();
  });

  it('collapses a step with the keyboard', async () => {
    const { user } = setup();
    screen.getByRole('button', { name: /crop\.title/ }).focus();
    await user.keyboard('{Enter}');
    expect(screen.queryByText('crop settings')).toBeNull();
    expect(screen.getByRole('button', { name: /crop\.title/, expanded: false })).toBeTruthy();
  });

  it('switches a step on or off without collapsing it', async () => {
    const { user, onToggleStep } = setup();
    await user.click(screen.getAllByTitle('common.disable')[0]);
    await user.click(screen.getByTitle('common.enable'));
    expect(onToggleStep.mock.calls).toEqual([['crop'], ['resize']]);
    expect(screen.getByText('crop settings')).toBeTruthy();
  });

  it.each([
    ['without an image', { hasImage: false }],
    ['during an export', { isProcessing: true }],
    ['during a copy', { isCopying: true }],
  ])('blocks export and copy %s', async (_label, props) => {
    const { user, onExport, onCopyToClipboard } = setup(props);
    const copy = download().parentElement!.nextElementSibling!.querySelector('button')!;
    await user.click(download());
    await user.click(copy);
    expect(onExport).not.toHaveBeenCalled();
    expect(onCopyToClipboard).not.toHaveBeenCalled();
  });

  it('says what it is busy with', () => {
    setup({ isProcessing: true, isCopying: true });
    expect(screen.getByText('common.processing')).toBeTruthy();
    expect(screen.getByText('common.copying')).toBeTruthy();
  });

  it('leaves out the copy button when copying is not offered', () => {
    setup({ onCopyToClipboard: undefined });
    expect(download().parentElement!.nextElementSibling).toBeNull();
  });

  it.each([
    ['Win32', 'Ctrl+Enter'],
    ['MacIntel', '⌘↵'],
  ])('shows the export shortcut of %s', async (platform, shortcut) => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
    const { user } = setup();
    await user.hover(download());
    expect(screen.getByText(shortcut)).toBeTruthy();
  });
});
