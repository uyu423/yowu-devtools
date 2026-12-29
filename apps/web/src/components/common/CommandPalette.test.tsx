import { act, fireEvent, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { tools } from '@/tools';
import { renderApp } from '@/test/renderApp';
import { CommandPalette } from './CommandPalette';

function openPalette(entry = '/') {
  const onClose = vi.fn();
  const view = renderApp(<CommandPalette isOpen onClose={onClose} />, entry);
  return { onClose, ...view };
}

function Host() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button onClick={() => setIsOpen(true)}>Open</button>
      <CommandPalette isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}

const titles = new Set(tools.map((tool) => tool.title));
/** Tool names in the order they are listed */
const listed = () =>
  screen
    .queryAllByText((text) => titles.has(text))
    .map((element) => element.textContent);
const row = (title: string) =>
  screen.getByText(title).closest<HTMLElement>('[data-index]')!;
const searchBox = () =>
  screen.getByPlaceholderText<HTMLInputElement>('Search tools...');

const seedRecent = (...ids: string[]) =>
  localStorage.setItem(
    STORAGE_KEYS.common.recentTools,
    JSON.stringify(ids.map((toolId) => ({ toolId, timestamp: 1 })))
  );
const seedFavorites = (...ids: string[]) =>
  localStorage.setItem(STORAGE_KEYS.common.favorites, JSON.stringify(ids));

describe('listing', () => {
  it('shows nothing while closed and ignores the keyboard', async () => {
    const onClose = vi.fn();
    const { user, location } = renderApp(
      <CommandPalette isOpen={false} onClose={onClose} />
    );
    await user.keyboard('{Enter}{Escape}');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(location().pathname).toBe('/');
  });

  it('focuses the search box and lists every tool', () => {
    openPalette();
    expect(document.activeElement).toBe(searchBox());
    expect(listed()).toHaveLength(tools.length);
  });

  it('puts the recent tool first, then favorites, without duplicates', () => {
    seedRecent('yaml');
    seedFavorites('hash', 'yaml');
    openPalette();
    expect(listed().slice(0, 2)).toEqual(['YAML Converter', 'Hash Generator']);
    expect(listed()).toHaveLength(tools.length);
    expect(within(row('YAML Converter')).getByTitle('Recent')).toBeTruthy();
    expect(within(row('YAML Converter')).getByTitle('Favorites')).toBeTruthy();
    expect(within(row('Hash Generator')).queryByTitle('Recent')).toBeNull();
  });

  it('marks experimental tools as beta', () => {
    openPalette();
    expect(within(row('Video Studio')).getByText('Beta')).toBeTruthy();
    expect(within(row('JSON Viewer')).queryByText('Beta')).toBeNull();
  });
});

describe('search', () => {
  it.each([
    ['an exact title, ignoring case', 'cron parser', 'Cron Parser'],
    ['the start of a title', 'passw', 'Password Generator'],
    ['a keyword', 'kst', 'Time Converter'],
    ['a description', 'pretty print', 'JSON Viewer'],
    ['the tool id', 'jwt-encoder', 'JWT Encoder'],
    ['letters in order', 'pwgn', 'Password Generator'],
  ])('finds a tool by %s', async (_name, query, expected) => {
    const { user } = openPalette();
    await user.type(searchBox(), query);
    expect(listed()[0]).toBe(expected);
    expect(listed().length).toBeLessThan(tools.length);
  });

  it('ranks an exact match above partial matches', async () => {
    const { user } = openPalette();
    await user.type(searchBox(), 'text diff');
    expect(listed()[0]).toBe('Text Diff');
  });

  it('explains when nothing matches and Enter does nothing', async () => {
    const { user, onClose, location } = openPalette();
    await user.type(searchBox(), 'zzzzqqq{Enter}');
    expect(screen.getByText('No results found')).toBeTruthy();
    expect(listed()).toEqual([]);
    expect(onClose).not.toHaveBeenCalled();
    expect(location().pathname).toBe('/');
  });

  it('treats blank input as no search', async () => {
    const { user } = openPalette();
    await user.type(searchBox(), '   ');
    expect(listed()).toHaveLength(tools.length);
  });

  it('starts with an empty search box when opened again', async () => {
    const { user } = renderApp(<Host />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.type(searchBox(), 'hash{Escape}');
    expect(screen.queryByRole('textbox')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(searchBox().value).toBe('');
    expect(document.activeElement).toBe(searchBox());
    expect(listed()).toHaveLength(tools.length);
  });
});

describe('search in another language', () => {
  it.each([
    ['/ko-KR/', '비밀번호', 'Password Generator'],
    ['/ko-KR/', 'pretty print', 'JSON Viewer'],
    ['/ja-JP/', 'パスワード', 'Password Generator'],
    ['/es-ES/', 'contraseñas', 'Password Generator'],
    // The name in the list and the heading of the page
    ['/', 'time converter', 'Time Converter'],
    ['/', 'unix timestamp converter', 'Time Converter'],
    ['/ko-KR/', 'time converter', 'Time Converter'],
    ['/ko-KR/', '유닉스 타임스탬프 변환기', 'Time Converter'],
    ['/zh-CN/', 'jwt在线生成工具', 'JWT Encoder'],
  ])('on %s "%s" finds %s', async (entry, query, expected) => {
    const { user } = openPalette(entry);
    await user.type(screen.getByRole('textbox'), query);
    expect(listed()[0]).toBe(expected);
  });
});

describe('keyboard use of the other controls', () => {
  it('Enter on a star changes the favorite and stays open', async () => {
    const { user, onClose, location } = openPalette();
    act(() =>
      within(row('Hash Generator'))
        .getByRole('button', { name: 'Add to favorites' })
        .focus()
    );
    await user.keyboard('{Enter}');
    expect(localStorage.getItem(STORAGE_KEYS.common.favorites)).toBe('["hash"]');
    expect(onClose).not.toHaveBeenCalled();
    expect(location().pathname).toBe('/');
  });

  it('Enter on the close button only closes', async () => {
    const { user, onClose, location } = openPalette();
    act(() => screen.getByRole('button', { name: 'Close' }).focus());
    await user.keyboard('{Enter}');
    expect(onClose).toHaveBeenCalledOnce();
    expect(location().pathname).toBe('/');
  });

  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'leaves keys to the input method while it composes text: %o',
    (init) => {
      const { onClose, location } = openPalette();
      for (const key of ['ArrowDown', 'Enter', 'Escape']) {
        expect(fireEvent.keyDown(searchBox(), { key, ...init })).toBe(true);
      }
      expect(onClose).not.toHaveBeenCalled();
      expect(location().pathname).toBe('/');
    }
  );
});

describe('opening a tool', () => {
  it('starts at the first result when opened again', async () => {
    const { user, location } = renderApp(<Host />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.keyboard('{ArrowDown}{ArrowDown}{Escape}');
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.keyboard('{Enter}');
    expect(location().pathname).toBe(`${tools[0].path}/`);
  });

  it('opens the best match with Enter and closes', async () => {
    const { user, onClose, location } = openPalette();
    await user.type(searchBox(), 'yaml{Enter}');
    expect(location().pathname).toBe('/yaml/');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('moves the selection with the arrow keys', async () => {
    const { user, location } = openPalette();
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}{Enter}');
    expect(location().pathname).toBe(`${tools[1].path}/`);
  });

  it('stops at the first result', async () => {
    const { user, location } = openPalette();
    await user.keyboard('{ArrowUp}{ArrowUp}{Enter}');
    expect(location().pathname).toBe(`${tools[0].path}/`);
  });

  it('stops at the last result', async () => {
    const { user, location } = openPalette();
    await user.keyboard(`{ArrowDown>${tools.length + 5}/}{Enter}`);
    expect(location().pathname).toBe(`${tools.at(-1)!.path}/`);
  });

  it('scrolls the selected result into view', async () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    const { user } = openPalette();
    await user.keyboard('{ArrowDown}');
    expect(scroll.mock.contexts.at(-1)).toBe(row(tools[1].title));
    expect(scroll).toHaveBeenLastCalledWith({
      block: 'nearest',
      behavior: 'smooth',
    });
  });

  it('scrolls without an animation for reduced motion', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    const { user } = openPalette();
    await user.keyboard('{ArrowDown}');
    expect(scroll).toHaveBeenLastCalledWith({
      block: 'nearest',
      behavior: 'auto',
    });
  });

  it('selects the first result again after the search changes', async () => {
    const { user, location } = openPalette();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await user.type(searchBox(), 'hash{Enter}');
    expect(location().pathname).toBe('/hash/');
  });

  it('opens a clicked tool and keeps the current language', async () => {
    const { user, onClose, location } = openPalette('/ko-KR/');
    await user.click(screen.getByText('Text Diff'));
    expect(location().pathname).toBe('/ko-KR/diff/');
    expect(onClose).toHaveBeenCalledOnce();
  });
});

it('is a named dialog that returns the focus', async () => {
  const { user } = renderApp(<Host />);
  const opener = screen.getByRole('button', { name: 'Open' });
  await user.click(opener);
  expect(screen.getByRole('dialog', { name: 'Search tools...' })).toBeTruthy();
  expect(document.activeElement).toBe(searchBox());
  await user.keyboard('{Escape}');
  expect(document.activeElement).toBe(opener);
});

describe('closing', () => {
  it('closes with Escape without navigating', async () => {
    const { user, onClose, location } = openPalette('/json/');
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
    expect(location().pathname).toBe('/json/');
  });

  it('closes on a click outside but not on a click inside', async () => {
    const { user, onClose, container } = openPalette();
    await user.click(searchBox());
    expect(onClose).not.toHaveBeenCalled();
    await user.click(container.firstElementChild!);
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('favorites', () => {
  it('adds and removes a favorite without opening the tool', async () => {
    const { user, onClose, location } = openPalette();
    const saved = () =>
      JSON.parse(localStorage.getItem(STORAGE_KEYS.common.favorites) ?? '[]');

    await user.click(
      within(row('Hash Generator')).getByRole('button', {
        name: 'Add to favorites',
      })
    );
    expect(saved()).toEqual(['hash']);
    expect(listed()[0]).toBe('Hash Generator');

    await user.click(
      within(row('Hash Generator')).getByRole('button', {
        name: 'Remove from favorites',
      })
    );
    expect(saved()).toEqual([]);
    expect(onClose).not.toHaveBeenCalled();
    expect(location().pathname).toBe('/');
  });
});
