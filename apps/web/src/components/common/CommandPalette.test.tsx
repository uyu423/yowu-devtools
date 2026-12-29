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
    .queryAllByRole('option')
    .map((option) => within(option).getByText((text) => titles.has(text)))
    .map((element) => element.textContent);
const row = (title: string) =>
  screen.getByText(title).closest<HTMLElement>('[role="option"]')!;
const groupNames = () =>
  screen
    .getAllByRole('group')
    .map(
      (group) =>
        document.getElementById(group.getAttribute('aria-labelledby')!)!
          .textContent
    );
const searchBox = () => screen.getByRole<HTMLInputElement>('combobox');
/** The option that screen readers announce while the focus is in the field */
const announced = () => {
  const id = searchBox().getAttribute('aria-activedescendant');
  const option = id && document.getElementById(id);
  if (!option) return null;
  expect(option.getAttribute('aria-selected')).toBe('true');
  expect(screen.getAllByRole('option', { selected: true })).toEqual([option]);
  return option.getAttribute('href');
};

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
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(location().pathname).toBe('/');
  });

  it('focuses the search box and lists every tool in its group', () => {
    openPalette();
    expect(document.activeElement).toBe(searchBox());
    expect(new Set(listed())).toEqual(titles);
    expect(listed()).toHaveLength(tools.length);
    // The order of the sidebar and the home page
    expect(listed().slice(0, 3)).toEqual([
      'JSON Viewer',
      'YAML Converter',
      'Properties to YAML',
    ]);
    expect(groupNames()).toEqual([
      'Convert and format',
      'Text and expressions',
      'Security and generators',
      'API and HTTP',
      'Images and video',
    ]);
  });

  it('puts favorites first, then recent tools, without duplicates', () => {
    seedRecent('yaml', 'cron');
    seedFavorites('hash', 'yaml');
    openPalette();
    expect(groupNames().slice(0, 3)).toEqual([
      'Favorites',
      'Recent',
      'Convert and format',
    ]);
    expect(listed().slice(0, 3)).toEqual([
      'Hash Generator',
      'YAML Converter',
      'Cron Parser',
    ]);
    expect(listed()).toHaveLength(tools.length);
  });

  it('marks experimental tools as beta', () => {
    openPalette();
    expect(within(row('Video Studio')).getByText('Beta')).toBeTruthy();
    expect(within(row('JSON Viewer')).queryByText('Beta')).toBeNull();
  });

  it('says what a tool does in the language of the page', () => {
    openPalette('/ko-KR/');
    expect(row('Text Diff').textContent).toMatch(/^Text Diff.*[가-힣]/);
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

  it('puts the group of the best match first', async () => {
    const { user } = openPalette();
    await user.type(searchBox(), 'jwt encoder');
    expect(groupNames()[0]).toBe('Security and generators');
    expect(announced()).toBe('/jwt-encoder/');
  });

  it('explains when nothing matches and Enter does nothing', async () => {
    const { user, onClose, location } = openPalette();
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('');
    await user.type(searchBox(), 'zzzzqqq{Enter}');
    expect(status.textContent).toBe(
      'No tool found for "zzzzqqq". Try another word, for example json or compare.'
    );
    expect(listed()).toEqual([]);
    expect(announced()).toBeNull();
    expect(searchBox().getAttribute('aria-expanded')).toBe('false');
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
    expect(screen.queryByRole('combobox')).toBeNull();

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
    await user.type(searchBox(), query);
    expect(listed()[0]).toBe(expected);
  });
});

describe('keyboard', () => {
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
      expect(announced()).toBe('/json/');
      expect(onClose).not.toHaveBeenCalled();
      expect(location().pathname).toBe('/');
    }
  );

  it('controls the list from the field, which is the only stop for it', async () => {
    const { user } = openPalette();
    expect(searchBox().getAttribute('aria-controls')).toBe(
      screen.getByRole('listbox').id
    );
    expect(searchBox().getAttribute('aria-expanded')).toBe('true');
    expect(announced()).toBe('/json/');
    await user.keyboard('{ArrowDown}');
    expect(announced()).toBe('/yaml/');
    expect(document.activeElement).toBe(searchBox());
    // Tab goes over the options
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: /to favorites$/ })
    );
  });
});

describe('opening a tool', () => {
  it('starts at the first result when opened again', async () => {
    const { user, location } = renderApp(<Host />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.keyboard('{ArrowDown}{ArrowDown}{Escape}');
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.keyboard('{Enter}');
    expect(location().pathname).toBe('/json/');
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
    expect(location().pathname).toBe('/yaml/');
  });

  it('stops at the first result', async () => {
    const { user, location } = openPalette();
    await user.keyboard('{ArrowUp}{ArrowUp}{Enter}');
    expect(location().pathname).toBe('/json/');
  });

  it('stops at the last result', async () => {
    const { user, location } = openPalette();
    await user.keyboard(`{ArrowDown>${tools.length + 5}/}{Enter}`);
    expect(location().pathname).toBe('/video-studio/');
  });

  it('scrolls the selected result into view', async () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    const { user } = openPalette();
    await user.keyboard('{ArrowDown}');
    expect(scroll.mock.contexts.at(-1)).toBe(row('YAML Converter'));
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
  expect(screen.getByRole('dialog', { name: 'Search tools' })).toBeTruthy();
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
  it('adds and removes the selected tool without opening it', async () => {
    const { user, onClose, location } = openPalette();
    const saved = () =>
      JSON.parse(localStorage.getItem(STORAGE_KEYS.common.favorites) ?? '[]');

    await user.type(searchBox(), 'hash');
    await user.click(
      screen.getByRole('button', { name: 'Add Hash Generator to favorites' })
    );
    expect(saved()).toEqual(['hash']);

    await user.clear(searchBox());
    expect(listed()[0]).toBe('Hash Generator');
    await user.click(
      screen.getByRole('button', {
        name: 'Remove Hash Generator from favorites',
      })
    );
    expect(saved()).toEqual([]);
    // Still the selected one, now in its group
    expect(announced()).toBe('/hash/');
    expect(onClose).not.toHaveBeenCalled();
    expect(location().pathname).toBe('/');
  });
});
