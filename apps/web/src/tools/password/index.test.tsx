import { fireEvent, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeSharePayload } from '@/lib/shareUrl';
import { buildToolStateKey } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { passwordTool } from '.';

function seed(state: object) {
  localStorage.setItem(
    buildToolStateKey('password'),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const NONE = {
  includeUppercase: false,
  includeLowercase: false,
  includeNumbers: false,
  includeSymbols: false,
};

const listed = () =>
  Array.from(document.querySelectorAll('code'), (node) => node.textContent!);
/** The only password */
const result = () => {
  expect(listed()).toHaveLength(1);
  return listed()[0];
};
const field = (name: string) => screen.getByRole('spinbutton', { name });

/** Random bytes 0, 1, 2, ... so a long password walks through every allowed character */
function mockSequentialBytes() {
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    (array as Uint8Array).forEach((_, i, bytes) => (bytes[i] = i));
    return array;
  });
}

/** The distinct characters the generator can produce, in code point order */
function alphabet(options: object) {
  mockSequentialBytes();
  seed({ length: 128, ...options });
  renderApp(<passwordTool.Component />);
  return [...new Set(result())].sort().join('');
}
const sorted = (text: string) => [...text].sort().join('');

beforeEach(() => {
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});

describe('character rules', () => {
  it.each([
    ['uppercase letters', { includeUppercase: true }, UPPER],
    ['lowercase letters', { includeLowercase: true }, LOWER],
    ['digits', { includeNumbers: true }, DIGITS],
    ['symbols', { includeSymbols: true }, '!@#$%^&*()_+-=[]{}|;:,.<>?/~`'],
  ])('uses all %s and nothing else', (_name, options, expected) => {
    expect(alphabet({ ...NONE, ...options })).toBe(sorted(expected));
  });

  it('combines every enabled type', () => {
    expect(alphabet({ includeSymbols: false })).toBe(
      sorted(UPPER + LOWER + DIGITS)
    );
  });

  it('leaves out i, l, 1, I, L, o, 0 and O when similar characters are excluded', () => {
    expect(alphabet({ includeSymbols: false, excludeSimilar: true })).toBe(
      sorted(
        'ABCDEFGHJKMNPQRSTUVWXYZ' + 'abcdefghjkmnpqrstuvwxyz' + '23456789'
      )
    );
  });

  it('leaves out every ambiguous symbol the option lists', () => {
    const allowed = alphabet({
      ...NONE,
      includeSymbols: true,
      excludeAmbiguous: true,
    });
    expect(allowed).toBe(sorted('!@#$%^&*_+-=|?'));
  });

  it('applies the check boxes to the next password', async () => {
    mockSequentialBytes();
    const { user } = renderApp(<passwordTool.Component />);
    await user.click(screen.getByLabelText('Uppercase (A-Z)'));
    await user.click(screen.getByLabelText('Lowercase (a-z)'));
    await user.click(screen.getByLabelText('Symbols (!@#$...)'));
    expect(result()).toBe('0123456789012345');
    await user.click(
      screen.getByRole('checkbox', { name: /^Exclude similar characters/ })
    );
    expect(result()).toBe('2345678923456789');
    await user.click(screen.getByLabelText('Numbers (0-9)'));
    await user.click(screen.getByLabelText('Symbols (!@#$...)'));
    await user.click(screen.getByRole('checkbox', { name: 'Exclude ambiguous symbols' }));
    expect(result()).toMatch(/^[!@#$%^&*_+\-=|?]{16}$/);
  });

  // 256 is no multiple of 10 or 26: with a plain remainder, the bytes from 250 (or
  // 234) on would make the first characters more likely than the others
  it.each([
    ['digits', { includeNumbers: true }, 248, '8901234567890123'],
    ['lowercase letters', { includeLowercase: true }, 250, 'abcdefghijklmnop'],
  ])('gives all %s the same chance', (_name, options, firstByte, expected) => {
    let next = firstByte;
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      // A Uint8Array starts again at 0 after 255
      (array as Uint8Array).forEach((_, i, bytes) => (bytes[i] = next++));
      return array;
    });
    seed({ length: 16, ...NONE, ...options });
    renderApp(<passwordTool.Component />);
    // Every rejected byte is replaced by the next one
    expect(result()).toBe(expected);
  });

  it('asks for a character type when none is selected', async () => {
    seed({ ...NONE, includeNumbers: true });
    const { user } = renderApp(<passwordTool.Component />);
    expect(result()).toMatch(/^\d{16}$/);
    await user.click(screen.getByLabelText('Numbers (0-9)'));
    expect(
      screen.getByText('At least one character type must be selected')
    ).toBeTruthy();
    expect(listed()).toEqual([]);
    expect(screen.queryByRole('button', { name: /^Copy/ })).toBeNull();
  });
});

describe('length and count', () => {
  it('follows the slider and the number field', () => {
    renderApp(<passwordTool.Component />);
    expect(result()).toHaveLength(16);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '40' } });
    expect(result()).toHaveLength(40);
    expect((field('Length') as HTMLInputElement).value).toBe('40');
    fireEvent.pointerUp(screen.getByRole('slider'));
    fireEvent.change(field('Length'), { target: { value: '12' } });
    expect(result()).toHaveLength(12);
    expect(screen.getByRole<HTMLInputElement>('slider').value).toBe('12');
  });

  it.each(['1000', '1', ''])('keeps the password for a typed length of %j and says why', (typed) => {
    renderApp(<passwordTool.Component />);
    const before = result();
    fireEvent.change(field('Length'), { target: { value: typed } });
    fireEvent.blur(field('Length'));
    expect(result()).toBe(before);
    expect(screen.getByText('Enter a whole number from 4 to 128.')).toBeTruthy();
  });

  it.each([3, 129])('rejects a stored length of %i', (length) => {
    seed({ length });
    renderApp(<passwordTool.Component />);
    expect(
      screen.getByText('Password length must be between 4 and 128')
    ).toBeTruthy();
    expect(listed()).toEqual([]);
  });

  it('follows a count within the limits', () => {
    seed({ count: 2 });
    renderApp(<passwordTool.Component />);
    fireEvent.change(field('Count'), { target: { value: '20' } });
    expect(new Set(listed()).size).toBe(20);
    fireEvent.change(field('Count'), { target: { value: '1' } });
    expect(result()).toHaveLength(16);
  });

  it.each(['99', '0', ''])('keeps the passwords for the count %j and says why', (typed) => {
    seed({ count: 2 });
    renderApp(<passwordTool.Component />);
    const before = listed();
    fireEvent.change(field('Count'), { target: { value: typed } });
    fireEvent.blur(field('Count'));
    expect(listed()).toEqual(before);
    expect(screen.getByText('Enter a whole number from 1 to 20.')).toBeTruthy();
  });

  it('makes at most 20 passwords for a link with a higher count', () => {
    seed({ count: 100_000_000 });
    renderApp(<passwordTool.Component />);
    expect(listed()).toHaveLength(20);
  });

  it('creates new passwords on request', async () => {
    const { user } = renderApp(<passwordTool.Component />);
    const before = result();
    await user.click(screen.getByRole('button', { name: 'Regenerate' }));
    expect(result()).toHaveLength(16);
    expect(result()).not.toBe(before);
    const second = result();
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(result()).not.toBe(second);
  });

  it('restores the default options on reset', async () => {
    seed({ length: 30, count: 4 });
    const { user } = renderApp(<passwordTool.Component />);
    expect(listed()).toHaveLength(4);
    await user.click(screen.getByTitle('Reset Tool'));
    expect(result()).toHaveLength(16);
  });
});

describe('strength', () => {
  // Digits carry log2(10) = 3.32 bits each: 13, 33, 53 and 66 bits
  const cases: [number, string][] = [
    [4, 'Weak'],
    [10, 'Medium'],
    [16, 'Strong'],
    [20, 'Very Strong'],
  ];

  it.each(cases)('rates %i random digits as %s', (length, label) => {
    seed({ ...NONE, includeNumbers: true, length });
    renderApp(<passwordTool.Component />);
    expect(screen.getByText(label)).toBeTruthy();
  });

  it.each(cases)('rates each of several %i digit passwords as %s', (length, label) => {
    seed({ ...NONE, includeNumbers: true, length, count: 3 });
    renderApp(<passwordTool.Component />);
    expect(screen.getAllByText(label)).toHaveLength(3);
  });

  it('counts the smaller alphabet when similar characters are excluded', () => {
    // Six letters carry 28.2 bits from 26 characters but 27.1 from 23; Medium starts at 28
    seed({ ...NONE, includeUppercase: true, length: 6 });
    const { unmount } = renderApp(<passwordTool.Component />);
    expect(screen.getByText('Medium')).toBeTruthy();
    unmount();
    seed({ ...NONE, includeUppercase: true, length: 6, excludeSimilar: true });
    renderApp(<passwordTool.Component />);
    expect(screen.getByText('Weak')).toBeTruthy();
  });
});

describe('failures', () => {
  it('shows why the random source failed', () => {
    vi.spyOn(crypto, 'getRandomValues').mockImplementation(() => {
      throw new Error('no entropy');
    });
    renderApp(<passwordTool.Component />);
    expect(screen.getByText('no entropy')).toBeTruthy();
    expect(listed()).toEqual([]);
  });

  it('shows a general message for an unknown failure', () => {
    vi.spyOn(crypto, 'getRandomValues').mockImplementation(() => {
      throw 'broken';
    });
    renderApp(<passwordTool.Component />);
    expect(screen.getByText('Failed to generate password')).toBeTruthy();
  });
});

describe('copying and sharing', () => {
  it('copies the single password', async () => {
    const { user } = renderApp(<passwordTool.Component />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await navigator.clipboard.readText()).toBe(result());
  });

  it('copies the chosen password of a list', async () => {
    seed({ count: 3 });
    const { user } = renderApp(<passwordTool.Component />);
    await user.click(screen.getByRole('button', { name: 'Copy 3' }));
    expect(await navigator.clipboard.readText()).toBe(listed()[2]);
    expect(toast.success).toHaveBeenCalledWith('Password copied to clipboard');
    await user.click(screen.getByRole('button', { name: 'Copy All' }));
    expect(await navigator.clipboard.readText()).toBe(listed().join('\n'));
    expect(toast.success).toHaveBeenCalledWith('All passwords copied to clipboard');
  });

  it('shares the options without any password', async () => {
    seed({ length: 24 });
    const { user } = renderApp(<passwordTool.Component />, '/password/');
    await user.click(screen.getByTitle('Share State'));
    await user.click(screen.getByRole('button', { name: 'Copy Link' }));
    const link = new URL(await navigator.clipboard.readText());
    expect(decodeSharePayload(link.hash.slice(3), 'password')).toEqual({
      length: 24,
      includeUppercase: true,
      includeLowercase: true,
      includeNumbers: true,
      includeSymbols: true,
      excludeSimilar: false,
      excludeAmbiguous: false,
      count: 1,
    });
  });
});

function rejectClipboard() {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
    new Error('denied')
  );
}

describe('strength without ambiguous symbols', () => {
  it('counts the 14 symbols that remain', () => {
    // 8 characters of 14 carry 30.5 bits (Medium); of 11 only 27.7 (Weak)
    seed({ ...NONE, includeSymbols: true, excludeAmbiguous: true, length: 8 });
    renderApp(<passwordTool.Component />);
    expect(screen.getByText('Medium')).toBeTruthy();
  });
});

describe('failed copies', () => {
  it.each([1, 2])('reports the failure for %i passwords', async (count) => {
    seed({ count });
    const { user } = renderApp(<passwordTool.Component />);
    rejectClipboard();
    await user.click(screen.getAllByRole('button', { name: /^Copy/ })[1]);
    expect(toast.error).toHaveBeenCalledWith('Unable to copy to clipboard.');
    expect(toast.success).not.toHaveBeenCalled();
  });
});
