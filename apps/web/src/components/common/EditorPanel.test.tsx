import { useEffect, useState } from 'react';
import { EditorView } from '@codemirror/view';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS, buildUiKey } from '@/lib/storageKeys';
import { useTheme } from '@/hooks/useThemeHooks';
import { renderApp } from '@/test/renderApp';
import { EditorPanel } from './EditorPanel';

type Props = Partial<Parameters<typeof EditorPanel>[0]>;

function renderEditor(props: Props = {}) {
  const view = renderApp(<EditorPanel value="hello world" {...props} />);
  const panel = view.container.firstElementChild as HTMLElement;
  return { panel, height: () => panel.style.height, ...view };
}
const editor = () => screen.getByRole('textbox');
const classes = (text: string) => [...screen.getByText(text).classList];

describe('editing', () => {
  it('shows the value and reports changes', () => {
    const onChange = vi.fn();
    renderEditor({ onChange });
    expect(editor().textContent).toBe('hello world');
    act(() => {
      EditorView.findFromDOM(editor())!.dispatch({
        changes: { from: 0, to: 5, insert: 'bye' },
      });
    });
    expect(onChange).toHaveBeenCalledWith('bye world');
  });

  it('cannot be edited when read-only', () => {
    renderEditor({ readOnly: true });
    expect(editor().getAttribute('contenteditable')).toBe('false');
  });

  it('shows the placeholder only while empty', () => {
    const { unmount } = renderEditor({ value: '', placeholder: 'Paste here' });
    expect(screen.getByText('Paste here')).toBeTruthy();
    unmount();
    renderEditor({ placeholder: 'Paste here' });
    expect(screen.queryByText('Paste here')).toBeNull();
  });

  it('shows the title and explains it on hover', async () => {
    const { user } = renderEditor({
      title: 'Input',
      titleTooltip: 'What to convert',
    });
    const icon = screen.getByText('Input').parentElement!.querySelector('svg')!;
    expect(screen.queryByText('What to convert')).toBeNull();
    await user.hover(icon);
    expect(screen.getByText('What to convert')).toBeTruthy();
  });

  it('keeps the text when the theme is dark', () => {
    localStorage.setItem(STORAGE_KEYS.common.theme, 'dark');
    renderEditor();
    expect(editor().textContent).toBe('hello world');
  });
});

describe('theme change', () => {
  let changeTheme!: (next: 'light' | 'dark' | 'system') => void;
  // Change the theme while mounted, as the app does with setTheme
  function renderWithThemeChange() {
    function Example() {
      const { setTheme } = useTheme();
      useEffect(() => {
        changeTheme = setTheme;
      }, [setTheme]);
      return <EditorPanel value="hello world" />;
    }
    renderApp(<Example />);
  }

  it('keeps the same editor when the theme changes', () => {
    renderWithThemeChange();
    const viewBefore = EditorView.findFromDOM(editor())!;
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    act(() => changeTheme('dark'));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(EditorView.findFromDOM(editor())).toBe(viewBefore);
    expect(editor().textContent).toBe('hello world');
  });

  it('keeps undo after the theme changes', () => {
    renderWithThemeChange();
    act(() => {
      EditorView.findFromDOM(editor())!.dispatch({
        changes: { from: 0, to: 5, insert: 'bye' },
      });
    });
    expect(editor().textContent).toBe('bye world');
    act(() => changeTheme('dark'));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(editor().textContent).toBe('bye world');
    act(() => {
      fireEvent.keyDown(editor(), { key: 'z', ctrlKey: true });
    });
    expect(editor().textContent).toBe('hello world');
  });
});

describe('Mod-Enter', () => {
  it('does not change the text but reaches a window listener', () => {
    const onChange = vi.fn();
    const onWindowKeyDown = vi.fn();
    renderEditor({ onChange });
    window.addEventListener('keydown', onWindowKeyDown);
    act(() => {
      fireEvent.keyDown(editor(), { key: 'Enter', ctrlKey: true });
    });
    window.removeEventListener('keydown', onWindowKeyDown);
    expect(onChange).not.toHaveBeenCalled();
    expect(editor().textContent).toBe('hello world');
    expect(onWindowKeyDown).toHaveBeenCalledOnce();
    expect(onWindowKeyDown.mock.calls[0][0]).toMatchObject({
      key: 'Enter',
      ctrlKey: true,
    });
  });

  it('still inserts a line break on Enter alone', () => {
    const onChange = vi.fn();
    renderEditor({ onChange });
    act(() => {
      fireEvent.keyDown(editor(), { key: 'Enter' });
    });
    expect(onChange).toHaveBeenCalledWith('\nhello world');
  });
});

describe('highlights', () => {
  it.each(['light', 'dark'])('has the classes of each range in %s mode', (theme) => {
    localStorage.setItem(STORAGE_KEYS.common.theme, theme);
    renderEditor({
      highlights: [
        { from: 0, to: 5, className: 'bg-mark-1 font-semibold' },
        { from: 6, to: 11, className: 'bg-match' },
      ],
    });
    // The text colour of the editor theme has less than 4.5:1 on some colours
    expect(classes('hello')).toEqual(['text-foreground', 'bg-mark-1', 'font-semibold']);
    expect(classes('world')).toEqual(['text-foreground', 'bg-match']);
    expect(editor().textContent).toBe('hello world');
  });

  it('follows new ranges', () => {
    const first = [{ from: 0, to: 5, className: 'bg-match' }];
    const second = [{ from: 6, to: 11, className: 'bg-match' }];
    let show!: (highlights: typeof first) => void;
    function Example() {
      const [highlights, setHighlights] = useState<typeof first>([]);
      useEffect(() => {
        show = setHighlights;
      }, []);
      return <EditorPanel value="hello world" highlights={highlights} />;
    }
    const { container } = renderApp(<Example />);
    const marked = () =>
      Array.from(container.querySelectorAll('.bg-match'), (mark) => mark.textContent);
    act(() => show(first));
    expect(marked()).toEqual(['hello']);
    act(() => show(second));
    expect(marked()).toEqual(['world']);
    act(() => show([]));
    expect(marked()).toEqual([]);
  });

  it('keeps a highlight on screen while the text changes', () => {
    renderEditor({ highlights: [{ from: 0, to: 5, className: 'bg-match' }] });
    act(() => {
      EditorView.findFromDOM(editor())!.dispatch({
        changes: { from: 11, insert: '!' },
      });
    });
    expect(classes('hello')).toContain('bg-match');
    // More text than the ranges expect is no problem, and neither is less
    act(() => {
      EditorView.findFromDOM(editor())!.dispatch({ changes: { from: 3, to: 12 } });
    });
    expect(editor().textContent).toBe('hel');
  });
});

describe('resizing', () => {
  const KEY = buildUiKey('demo:height');
  const handle = () => screen.getByTitle(/drag to resize/i);

  it('has no handle unless resizable', () => {
    renderEditor();
    expect(screen.queryByTitle(/drag to resize/i)).toBeNull();
  });

  it('follows the mouse within the limits until release', () => {
    const { height } = renderEditor({
      resizable: true,
      minHeight: 150,
      maxHeight: 400,
      heightStorageKey: 'demo:height',
    });
    expect(height()).toBe('192px');
    fireEvent.mouseMove(document, { clientY: 300 });
    expect(height()).toBe('192px');

    fireEvent.mouseDown(handle());
    expect(document.body.style.cursor).toBe('row-resize');
    fireEvent.mouseMove(document, { clientY: 300 });
    expect(height()).toBe('300px');
    expect(localStorage.getItem(KEY)).toBeNull();
    fireEvent.mouseMove(document, { clientY: 10 });
    expect(height()).toBe('150px');
    fireEvent.mouseMove(document, { clientY: 9999 });
    expect(height()).toBe('400px');

    fireEvent.mouseUp(document);
    expect(document.body.style.cursor).toBe('');
    expect(localStorage.getItem(KEY)).toBe('400');
    fireEvent.mouseMove(document, { clientY: 200 });
    expect(height()).toBe('400px');
  });

  it('is resized with the keyboard', async () => {
    const { user, height } = renderEditor({
      resizable: true,
      minHeight: 150,
      maxHeight: 400,
    });
    const separator = screen.getByRole('separator', { name: 'Resize editor' });
    act(() => separator.focus());
    expect(document.activeElement).toBe(separator);
    expect(separator.getAttribute('aria-valuenow')).toBe('192');
    await user.keyboard('{ArrowDown}');
    expect(height()).toBe('212px');
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(height()).toBe('172px');
    await user.keyboard('{Home}{ArrowUp}');
    expect(height()).toBe('150px');
    await user.keyboard('{End}{ArrowDown}');
    expect(height()).toBe('400px');
    await user.keyboard('x');
    expect(height()).toBe('400px');
    expect(separator.getAttribute('aria-valuenow')).toBe('400');
  });

  it.each([
    ['with', 'Input'],
    ['without', undefined],
  ])('is resized with single clicks %s a title', async (_name, title) => {
    const { user, height } = renderEditor({
      title,
      resizable: true,
      minHeight: 150,
      maxHeight: 300,
    });
    const button = (name: string) =>
      screen.getByRole<HTMLButtonElement>('button', { name });
    const shorter = button('Make editor shorter');
    const taller = button('Make editor taller');

    await user.click(taller);
    expect(height()).toBe('252px');
    // The click must not start a drag
    fireEvent.mouseMove(document, { clientY: 200 });
    expect(height()).toBe('252px');
    await user.click(taller);
    expect(height()).toBe('300px');
    expect(taller.disabled).toBe(true);

    await user.click(shorter);
    expect(height()).toBe('240px');
    await user.click(shorter);
    await user.click(shorter);
    expect(height()).toBe('150px');
    expect(shorter.disabled).toBe(true);
    expect(taller.disabled).toBe(false);
  });

  it('offers no resize buttons unless resizable', () => {
    renderEditor({ title: 'Input' });
    expect(screen.queryByRole('button', { name: /make editor/i })).toBeNull();
  });

  it('explains the handle in the current language', () => {
    renderApp(<EditorPanel value="" resizable />, '/ja-JP/');
    expect(
      screen.getByRole('separator', { name: 'エディターのサイズを変更' }).title
    ).toBe('ドラッグしてサイズを変更');
  });

  it('follows a finger until release', () => {
    const { height } = renderEditor({ resizable: true });
    fireEvent.touchStart(handle());
    fireEvent.touchMove(document, { touches: [{ clientY: 250 }] });
    expect(height()).toBe('250px');
    fireEvent.touchEnd(document);
    fireEvent.touchMove(document, { touches: [{ clientY: 500 }] });
    expect(height()).toBe('250px');
  });

  it.each([
    ['320', '320px'],
    ['20', '192px'],
    ['5000', '192px'],
    ['tall', '192px'],
  ])('with a saved height of "%s" starts at %s', (saved, expected) => {
    localStorage.setItem(KEY, saved);
    const { height } = renderEditor({
      resizable: true,
      heightStorageKey: 'demo:height',
    });
    expect(height()).toBe(expected);
  });
});

describe('files', () => {
  const MB = 1024 * 1024;
  const textFile = (name = 'data.json') => {
    const file = new File([], name);
    file.text = async () => '{"from":"file"}';
    return file;
  };
  /** What the browser reports for a dragged file */
  const dragged = (...files: File[]) => ({
    dataTransfer: { types: ['Files'], files },
  });
  /** jsdom has no DragEvent, so `fireEvent.dragLeave` drops the related target */
  const leave = (from: Element, relatedTarget: Element) => {
    const event = new MouseEvent('dragleave', {
      bubbles: true,
      cancelable: true,
      relatedTarget,
    });
    fireEvent(from, Object.assign(event, dragged()));
  };
  function renderWithFile() {
    const onLoad = vi.fn();
    const onChange = vi.fn();
    const view = renderEditor({
      title: 'Input',
      onChange,
      file: { onLoad, accept: '.json', maxSize: 2 * MB },
    });
    return { onLoad, onChange, ...view };
  }

  it('opens the dialog with a button that states the limits', async () => {
    const { user, panel, onLoad } = renderWithFile();
    const input = panel.querySelector<HTMLInputElement>('input[type="file"]')!;
    const open = vi.spyOn(input, 'click');
    const button = screen.getByRole('button', { name: 'Choose File' });
    expect(button.title).toBe('Accepted: .json • Max 2MB');
    await user.click(button);
    expect(open).toHaveBeenCalledOnce();
    await user.upload(input, textFile());
    await waitFor(() =>
      expect(onLoad).toHaveBeenCalledWith('{"from":"file"}', 'data.json')
    );
  });

  it('takes a file dropped on the text instead of inserting it there', async () => {
    const { panel, onLoad, onChange } = renderWithFile();
    // False: the default is prevented, so the browser does not open the file
    expect(fireEvent.dragOver(editor(), dragged())).toBe(false);
    expect(panel.classList).toContain('outline-accent');
    leave(editor(), panel);
    expect(panel.classList).toContain('outline-accent');
    leave(panel, document.body);
    expect(panel.classList).not.toContain('outline-accent');

    expect(fireEvent.drop(editor(), dragged(textFile()))).toBe(false);
    await waitFor(() => expect(onLoad).toHaveBeenCalledOnce());
    expect(onChange).not.toHaveBeenCalled();
  });

  it('refuses other types and leaves dragged text to the editor', () => {
    const { panel, onLoad } = renderWithFile();
    fireEvent.drop(editor(), dragged(textFile('photo.png')));
    fireEvent.dragOver(panel, {
      dataTransfer: { types: ['text/plain'], files: [] },
    });
    expect(panel.classList).not.toContain('outline-accent');
    expect(onLoad).not.toHaveBeenCalled();
  });

  it('has no button for files unless asked to', () => {
    const { panel } = renderEditor({ title: 'Input' });
    expect(screen.queryByRole('button')).toBeNull();
    expect(panel.querySelector('input')).toBeNull();
  });
});

it('fills the available height when asked to', async () => {
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(480);
  const { container } = renderEditor({ className: 'h-full' });
  await waitFor(() => {
    const styles = EditorView.findFromDOM(editor())!.dom;
    expect(getComputedStyle(styles).height).toBe('480px');
  });
  expect(container.textContent).toContain('hello world');
});
