import type { ComponentProps } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { MediaPanel } from './MediaPanel';
import { PictureFrame } from './PictureFrame';

const png = new File(['x'], 'a.png', { type: 'image/png' });
const text = new File(['x'], 'notes.txt', { type: 'text/plain' });
const OPEN = { name: 'photo.png', details: '1000 × 500, 2 KB' };

function setup(file: ComponentProps<typeof MediaPanel>['file'] = null) {
  const onFile = vi.fn();
  const view = renderApp(
    <MediaPanel
      accept="image/*"
      dropText="Drop an image here"
      hints={['PNG or JPEG', 'Or paste it']}
      replaceText="Drop to replace"
      file={file}
      onFile={onFile}
    >
      Preview of the file
    </MediaPanel>
  );
  return { ...view, onFile, input: () => view.container.querySelector('input')! };
}

describe.each([
  ['without a file', null, /Drop an image here/],
  ['with an open file', OPEN, 'Change File'],
])('%s', (_state, file, label) => {
  it('opens a chosen file, also the same one again', async () => {
    const { user, onFile } = setup(file);
    await user.upload(screen.getByLabelText(label), png);
    await user.upload(screen.getByLabelText(label), png);
    expect(onFile.mock.calls).toEqual([[png], [png]]);
  });

  it('ignores a dismissed file dialog', () => {
    const { onFile, input } = setup(file);
    fireEvent.change(input(), { target: { files: [] } });
    expect(onFile).not.toHaveBeenCalled();
  });

  it('is reached with Tab', async () => {
    const { user, input } = setup(file);
    await user.tab();
    expect(document.activeElement).toBe(input());
    expect(input().accept).toBe('image/*');
  });

  // The tool says why it cannot open a file of another type
  it('hands over any dropped file, which the browser must not open', () => {
    const { container, onFile } = setup(file);
    const zone = container.firstElementChild!;
    expect(fireEvent.dragOver(zone)).toBe(false);
    expect(fireEvent.drop(zone, { dataTransfer: { files: [text] } })).toBe(false);
    fireEvent.drop(zone, { dataTransfer: { files: [] } });
    expect(onFile).toHaveBeenCalledExactlyOnceWith(text);
  });
});

describe('while a file is dragged', () => {
  const leave = (zone: Element, relatedTarget: Element) =>
    fireEvent(zone, new MouseEvent('dragleave', { bubbles: true, relatedTarget }));

  it('marks the drop area', () => {
    const { container } = setup();
    const zone = container.firstElementChild!;
    const area = screen.getByText('Drop an image here').parentElement!;
    fireEvent.dragOver(zone);
    expect(area.classList.contains('border-accent')).toBe(true);
    // Moving across a child must not make it flicker
    leave(zone, area);
    expect(area.classList.contains('border-accent')).toBe(true);
    leave(zone, document.body);
    expect(area.classList.contains('border-accent')).toBe(false);
  });

  it('says that the open file is replaced', () => {
    const { container } = setup(OPEN);
    const zone = container.firstElementChild!;
    fireEvent.dragOver(zone);
    expect(screen.getByText('Drop to replace')).toBeTruthy();
    fireEvent.drop(zone, { dataTransfer: { files: [png] } });
    expect(screen.queryByText('Drop to replace')).toBeNull();
  });
});

it('shows name, details and preview only for an open file', () => {
  const { unmount } = setup();
  expect(screen.queryByText('Preview of the file')).toBeNull();
  expect(screen.getByText('Or paste it')).toBeTruthy();
  unmount();
  setup(OPEN);
  expect(screen.getByText('Preview of the file')).toBeTruthy();
  expect(screen.getByText('photo.png')).toBeTruthy();
  expect(screen.getByText('1000 × 500, 2 KB')).toBeTruthy();
});

describe('PictureFrame', () => {
  const show = (props: Omit<ComponentProps<typeof PictureFrame>, 'children'>) => {
    renderApp(
      <PictureFrame {...props}>
        <img alt="Photo" />
      </PictureFrame>
    );
    return screen.getByAltText('Photo').parentElement!;
  };

  it('mirrors first and turns second, like the export', () => {
    const picture = show({
      orientation: { rotation: 90, flipHorizontal: true, flipVertical: true },
    });
    // CSS applies the last function first
    expect(picture.style.transform).toBe('rotate(90deg) scaleX(-1) scaleY(-1)');
    // On its side, the width of the picture is limited by the height of the frame
    expect(picture.className).toContain('max-w-[100cqh]');
  });

  it('leaves an upright picture alone', () => {
    const picture = show({
      orientation: { rotation: 0, flipHorizontal: false, flipVertical: false },
    });
    expect(picture.style.transform).toBe('');
    expect(picture.className).toContain('max-w-[100cqw]');
  });
});
