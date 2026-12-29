import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildToolStateKey } from '@/lib/storageKeys';
import { readStoredTool } from '@/test/leavePage';
import { renderApp } from '@/test/renderApp';
import { stringLengthTool } from '.';

vi.mock('@uiw/react-codemirror', () => ({
  default: (props: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    editable?: boolean;
  }) => (
    <textarea
      value={props.value}
      placeholder={props.placeholder}
      readOnly={props.editable === false}
      onChange={(event) => props.onChange(event.target.value)}
    />
  ),
}));

function seed(state: object) {
  localStorage.setItem(
    buildToolStateKey('string-length'),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

const stat = (label: string) =>
  screen.getByText(label).previousElementSibling!.textContent;
const editor = () =>
  screen.getByPlaceholderText<HTMLTextAreaElement>('Enter or paste text here...');
const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!;

beforeEach(() => {
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});

describe('statistics', () => {
  it.each([
    // text, characters, without spaces, words, lines, bytes
    ['plain text', 'one two', 7, 6, 2, 1, 7],
    ['empty text', '', 0, 0, 0, 0, 0],
    ['white space only', ' \t ', 3, 0, 0, 1, 3],
    ['repeated and outer spaces', '  a   b ', 8, 2, 2, 1, 8],
    ['accented letters', 'é ü', 3, 2, 2, 1, 5],
    ['Korean text', '안녕 하세요', 6, 5, 2, 1, 16],
    ['full width spaces', '日本\u3000語', 4, 3, 2, 1, 12],
    ['all line break styles', 'a\nb\r\nc\rd', 8, 4, 4, 4, 8],
    ['a trailing line break', 'a\n', 2, 1, 1, 2, 2],
  ])(
    'counts %s',
    (_name, input, characters, noSpaces, words, lines, bytes) => {
      seed({ input });
      renderApp(<stringLengthTool.Component />);
      expect(stat('Characters')).toBe(String(characters));
      expect(stat('Without Spaces')).toBe(String(noSpaces));
      expect(stat('Words')).toBe(String(words));
      expect(stat('Lines')).toBe(String(lines));
      expect(stat('Bytes (UTF-8)')).toBe(`${bytes}B`);
    }
  );

  it.each([
    ['an emoji', '😀', 4],
    ['a joined family emoji', '👨‍👩‍👧', 18],
    ['a decomposed accent', 'e\u0301', 3],
  ])('counts the UTF-8 bytes of %s', (_name, input, bytes) => {
    seed({ input });
    renderApp(<stringLengthTool.Component />);
    expect(stat('Bytes (UTF-8)')).toBe(`${bytes}B`);
    expect(stat('Words')).toBe('1');
  });

  it('updates while typing and keeps the text', async () => {
    renderApp(<stringLengthTool.Component />);
    expect(stat('Characters')).toBe('21');
    fireEvent.change(editor(), { target: { value: 'x'.repeat(1234) } });
    await waitFor(() =>
      expect(stat('Characters')).toBe((1234).toLocaleString())
    );
    expect(readStoredTool('string-length').state.input).toHaveLength(1234);
  });

  it('writes numbers in the language of the page', () => {
    seed({ input: 'x'.repeat(12345) });
    renderApp(<stringLengthTool.Component />, '/es-ES/string-length/');
    // Characters, characters without spaces and bytes
    expect(screen.getAllByText('12.345', { selector: 'p' })).toHaveLength(3);
  });

  it('brings the sample text back', async () => {
    seed({ input: 'mine' });
    const { user } = renderApp(<stringLengthTool.Component />);
    await user.click(screen.getByRole('button', { name: 'Sample' }));
    expect(editor().value).toBe("Hello Yowu's DevTools");
    expect(toast.success).toHaveBeenCalledWith('Sample text loaded.');
  });
});

describe('file upload', () => {
  it('opens the file picker from the button', async () => {
    const { user } = renderApp(<stringLengthTool.Component />);
    const click = vi.spyOn(fileInput(), 'click').mockReturnValue();
    await user.click(screen.getByRole('button', { name: 'Choose File' }));
    expect(click).toHaveBeenCalledOnce();
  });

  it('counts the text of the chosen file', async () => {
    const { user } = renderApp(<stringLengthTool.Component />);
    await user.upload(fileInput(), new File(['한글\nabc'], 'note.txt'));
    await waitFor(() => expect(editor().value).toBe('한글\nabc'));
    await waitFor(() => expect(stat('Bytes (UTF-8)')).toBe('10B'));
    expect(toast.success).toHaveBeenCalledWith(
      'File "note.txt" loaded successfully'
    );
  });

  it('ignores a cancelled file dialog', () => {
    seed({ input: 'kept' });
    renderApp(<stringLengthTool.Component />);
    fireEvent.change(fileInput(), { target: { files: [] } });
    expect(editor().value).toBe('kept');
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('refuses files over 10 MB', async () => {
    seed({ input: 'kept' });
    const { user } = renderApp(<stringLengthTool.Component />);
    const file = new File(['x'], 'big.txt');
    Object.defineProperty(file, 'size', { value: 10 * 1024 * 1024 + 1 });
    await user.upload(fileInput(), file);
    expect(toast.error).toHaveBeenCalledWith(
      'File is too large. Maximum size is 10MB'
    );
    expect(editor().value).toBe('kept');
  });

  it('reports a file that cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const file = new File(['x'], 'bad.txt');
    file.text = () => Promise.reject(new Error('unreadable'));
    seed({ input: 'kept' });
    const { user } = renderApp(<stringLengthTool.Component />);
    await user.upload(fileInput(), file);
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Failed to read file')
    );
    expect(editor().value).toBe('kept');
  });
});

describe('loading from a URL', () => {
  const urlField = () =>
    screen.getByPlaceholderText<HTMLInputElement>('https://example.com/file.txt');
  const loadButton = () =>
    screen.getByRole<HTMLButtonElement>('button', { name: 'Load' });

  async function openDialog() {
    const view = renderApp(<stringLengthTool.Component />);
    await view.user.click(screen.getByRole('button', { name: 'Load from URL' }));
    return view;
  }

  it('replaces the text and closes the dialog', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      text: async () => 'remote text',
    }));
    vi.stubGlobal('fetch', fetchMock);
    const { user } = await openDialog();
    await user.type(urlField(), 'https://example.com/a.txt');
    await user.click(loadButton());
    await waitFor(() => expect(editor().value).toBe('remote text'));
    expect(fetchMock).toHaveBeenCalledWith('https://example.com/a.txt');
    expect(screen.queryByText('Enter URL')).toBeNull();
    expect(toast.success).toHaveBeenCalledWith('Text loaded from URL.');
  });

  it('shows progress and blocks a second request while loading', async () => {
    let finish!: (response: object) => void;
    const fetchMock = vi.fn(() => new Promise((done) => (finish = done)));
    vi.stubGlobal('fetch', fetchMock);
    const { user } = await openDialog();
    await user.type(urlField(), 'https://example.com/a.txt{Enter}');
    const pending = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Loading',
    });
    // Not `disabled`, which would take the focus away
    expect(pending.getAttribute('aria-disabled')).toBe('true');
    expect(pending.getAttribute('aria-busy')).toBe('true');
    expect(urlField().readOnly).toBe(true);
    await user.click(pending);
    fireEvent.keyDown(urlField(), { key: 'Enter' });
    expect(fetchMock).toHaveBeenCalledOnce();
    finish({ ok: true, text: async () => 'done' });
    await waitFor(() => expect(editor().value).toBe('done'));
  });

  it.each([
    ['an HTTP error', async () => ({ ok: false, status: 404 }), 'HTTP 404'],
    ['a network error', async () => { throw new TypeError('Failed to fetch'); }, 'Failed to fetch'],
    ['an unknown failure', async () => { throw 'x'; }, 'Unknown error'],
  ])('keeps the text after %s', async (_name, fetchImpl, details) => {
    vi.stubGlobal('fetch', vi.fn(fetchImpl));
    seed({ input: 'kept' });
    const { user } = await openDialog();
    await user.type(urlField(), 'https://example.com/a.txt');
    await user.click(loadButton());
    // In the dialog, where the address can be corrected
    const alert = await within(screen.getByRole('dialog')).findByRole('alert');
    expect(within(alert).getByText(details)).toBeTruthy();
    expect(toast.error).toHaveBeenCalledWith('Failed to load from URL.');
    expect(editor().value).toBe('kept');
  });

  it('checks the address before loading', async () => {
    const { user } = await openDialog();
    expect(loadButton().disabled).toBe(true);
    await user.type(urlField(), 'not a url');
    expect(screen.getByText('Invalid URL format.')).toBeTruthy();
    expect(loadButton().disabled).toBe(true);
    await user.clear(urlField());
    expect(screen.queryByText('Invalid URL format.')).toBeNull();
    await user.type(urlField(), 'ftp://example.com/a.txt');
    expect(
      screen.getByText('Only HTTP and HTTPS URLs are supported.')
    ).toBeTruthy();
  });

  it('closes with Escape, Cancel or a click outside, and opens empty again', async () => {
    const { user } = await openDialog();
    await user.type(urlField(), 'https://a.example');
    await user.keyboard('{Escape}');
    expect(screen.queryByText('Enter URL')).toBeNull();

    const open = screen.getByRole('button', { name: 'Load from URL' });
    await user.click(open);
    expect(urlField().value).toBe('');
    await waitFor(() => expect(document.activeElement).toBe(urlField()));
    await user.click(screen.getByText('CORS Restrictions'));
    expect(screen.getByText('Enter URL')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Enter URL')).toBeNull();

    await user.click(open);
    await user.click(document.querySelector('.fixed.inset-0')!);
    expect(screen.queryByText('Enter URL')).toBeNull();
  });
});

describe('characters people see', () => {
  it.each([
    ['an emoji', '😀', 1],
    ['an emoji with a skin tone', '👍🏽', 1],
    ['an emoji with a variation selector', '❤️', 1],
    ['a joined family emoji', '👨‍👩‍👧', 1],
    ['a flag', '🇰🇷', 1],
    ['two flags', '🇰🇷🇯🇵', 2],
    ['a keycap', '1️⃣', 1],
    ['a decomposed accent', 'cafe\u0301', 4],
    ['decomposed Hangul', '\u1112\u1161\u11ab', 1],
    ['a rare Chinese character', '𠮷野家', 3],
    ['emoji inside text', 'hi 😀 안녕', 7],
    ['a line break after an emoji', '😀\r\n', 3],
  ])('counts %s', (_name, input, characters) => {
    seed({ input });
    renderApp(<stringLengthTool.Component />);
    expect(stat('Characters')).toBe(String(characters));
    expect(stat('Without Spaces')).toBe(
      String(characters - (input.match(/\s/g)?.length ?? 0))
    );
  });

  it('counts code points when the browser has no Intl.Segmenter', () => {
    // Numbers are still formatted
    vi.stubGlobal('Intl', { NumberFormat: Intl.NumberFormat, Segmenter: undefined });
    seed({ input: 'a😀' });
    renderApp(<stringLengthTool.Component />);
    expect(stat('Characters')).toBe('2');
  });
});
