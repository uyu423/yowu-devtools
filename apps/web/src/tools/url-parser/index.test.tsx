import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { decodeSharePayload } from '@/lib/shareUrl';
import { buildToolStateKey } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { urlParserTool } from '.';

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
    buildToolStateKey('url-parser'),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

function parse(input: string, options: object = {}) {
  seed({ input, ...options });
  return renderApp(<urlParserTool.Component />, '/url-parser/');
}

/** Value shown next to "Protocol:", "Host:", ... or null when the row is missing */
const part = (label: string) =>
  screen.queryByText(`${label}:`)?.nextElementSibling?.textContent ?? null;
const rows = () => screen.getAllByRole('row').slice(1);
const cells = () =>
  rows().map((row) => {
    const [key, value] = within(row).getAllByRole('cell');
    return [key.textContent, value.textContent];
  });

beforeEach(() => {
  vi.spyOn(toast, 'success');
});

describe('URL parts', () => {
  it('splits a full URL and decodes its parameters', () => {
    parse('https://example.com/a/b?q=%ED%95%9C%EA%B8%80&page=2#top');
    expect(part('Protocol')).toBe('https');
    expect(part('Host')).toBe('example.com');
    expect(part('Path')).toBe('/a/b');
    expect(part('Fragment')).toBe('top');
    expect(screen.getByText('Parameters (2)')).toBeTruthy();
    expect(cells()).toEqual([
      ['q', '한글Encoded'],
      ['page', '2'],
    ]);
  });

  it('assumes https for a bare domain', () => {
    parse('example.com/path?x=1');
    expect(part('Protocol')).toBe('https');
    expect(part('Host')).toBe('example.com');
    expect(part('Path')).toBe('/path');
    expect(part('Fragment')).toBeNull();
  });

  it('shows the parts of a URL without parameters', () => {
    parse('http://example.com');
    expect(part('Protocol')).toBe('http');
    expect(part('Path')).toBe('/');
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText('Parsing failed')).toBeNull();
  });

  it('still reads the parameters of a URL with an invalid host', () => {
    parse('https://bad host/?a=1&b=x?y');
    expect(part('Host')).toBeNull();
    expect(cells()).toEqual([
      ['a', '1'],
      ['b', 'x?y'],
    ]);
  });

  it('copies each part', async () => {
    const { user } = parse('https://example.com/a?x=1#frag');
    const expected = [
      ['https', 'Protocol copied.'],
      ['example.com', 'Host copied.'],
      ['/a', 'Path copied.'],
      ['frag', 'Fragment copied.'],
    ];
    const buttons = screen.getAllByTitle(/^Copy /);
    for (const [index, [text, message]] of expected.entries()) {
      await user.click(buttons[index]);
      expect(await navigator.clipboard.readText()).toBe(text);
      expect(toast.success).toHaveBeenLastCalledWith(message);
    }
  });
});

describe('query strings', () => {
  it.each([
    ['with a question mark', '?a=1&b=2'],
    ['without a question mark', 'a=1&b=2'],
    ['after a relative path', '/search?a=1&b=2'],
    ['with empty pairs', '?&a=1&&b=2&'],
    ['with surrounding spaces', '  ?a=1&b=2  '],
  ])('reads parameters %s', (_name, input) => {
    parse(input);
    expect(cells()).toEqual([
      ['a', '1'],
      ['b', '2'],
    ]);
    expect(part('Host')).toBeNull();
  });

  it('keeps repeated keys, equals signs in values and encoded separators', () => {
    parse('?tag=a&tag=b&eq=x=y==&amp=1%262&k%20ey=v');
    expect(cells()).toEqual([
      ['tag', 'a'],
      ['tag', 'b'],
      ['eq', 'x=y=='],
      ['amp', '1&2Encoded'],
      ['k ey', 'v'],
    ]);
  });

  it('marks keys and values that are empty', () => {
    parse('?flag&empty=&=novalue');
    const shown = cells();
    expect(shown[0][0]).toBe('flag');
    expect(shown[0][1]).toContain('(empty)');
    expect(shown[1][1]).toContain('(empty)');
    expect(shown[2][0]).toContain('(empty)');
    expect(shown[2][1]).toBe('novalue');
  });

  it('shows malformed percent encoding unchanged', () => {
    parse('?bad=%E0%A4%A&ok=1');
    expect(cells()[0]).toEqual(['bad', '%E0%A4%AEncoded']);
    expect(cells()[1]).toEqual(['ok', '1']);
  });

  it.each(['?', '#only-fragment', '?#x'])(
    'reports that %j has no query string',
    (input) => {
      parse(input);
      expect(screen.getByText('Parsing failed')).toBeTruthy();
      expect(screen.getByText(/^No query string found/)).toBeTruthy();
      expect(screen.queryByRole('table')).toBeNull();
    }
  );

  it('shows nothing for blank input', () => {
    parse('   ');
    expect(screen.queryByText('Parsing failed')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });
});

describe('display options and actions', () => {
  it('switches between decoded and raw values', async () => {
    const { user } = parse('?q=a%20b&e=');
    await user.click(screen.getByRole('checkbox', { name: /Show raw values/ }));
    expect(cells()[0][1]).toBe('a bRaw: a%20bEncoded');
    await user.click(screen.getByRole('checkbox', { name: /Show decoded values/ }));
    expect(cells()[0][1]).toBe('Raw: a%20bEncoded');
    expect(cells()[1][1]).toContain('(empty)');
  });

  it('copies the value in the form that is shown', async () => {
    const { user } = parse('?q=a%20b');
    await user.click(within(rows()[0]).getByTitle(/^Copy /));
    expect(await navigator.clipboard.readText()).toBe('a b');
    await user.click(screen.getByRole('checkbox', { name: /Show decoded values/ }));
    await user.click(within(rows()[0]).getByTitle(/^Copy /));
    expect(await navigator.clipboard.readText()).toBe('a%20b');
  });

  it('copies the whole query string without the fragment', async () => {
    const { user } = parse('https://example.com/?a=1&b=%20#x');
    await user.click(
      within(screen.getByText('Parameters (2)').closest('div')!)
        .getByRole('button')
    );
    expect(await navigator.clipboard.readText()).toBe('a=1&b=%20');
    expect(toast.success).toHaveBeenCalledWith('Query string copied.');
  });

  it('parses after typing stops and clears on reset', async () => {
    const { user } = renderApp(<urlParserTool.Component />);
    fireEvent.change(screen.getByPlaceholderText(/^Enter a URL/), {
      target: { value: '?typed=yes' },
    });
    await waitFor(() => expect(cells()).toEqual([['typed', 'yes']]));
    await user.click(screen.getByTitle('Reset Tool'));
    await waitFor(() => expect(screen.queryByRole('table')).toBeNull());
  });

  it('puts the address only in the fragment of a share link', async () => {
    const { user } = parse('?secret=1');
    await user.click(screen.getByTitle('Share State'));
    await user.click(screen.getByRole('button', { name: 'Copy Link' }));
    const link = new URL(await navigator.clipboard.readText());
    expect(link.search).toBe('');
    expect(decodeSharePayload(link.hash.slice(3), 'url-parser')).toEqual({
      input: '?secret=1',
      showDecoded: true,
      showRaw: false,
    });
  });
});

describe('ports and form encoding', () => {
  it.each([
    ['http://localhost:3000/a?x=1', 'localhost:3000'],
    ['example.com:8080/a', 'example.com:8080'],
    ['https://[::1]:8443/', '[::1]:8443'],
  ])('keeps the port of %s', async (input, host) => {
    const { user } = parse(input);
    expect(part('Host')).toBe(host);
    await user.click(screen.getAllByTitle(/^Copy /)[1]);
    expect(await navigator.clipboard.readText()).toBe(host);
  });

  it('reads + as a space and %2B as a plus sign', async () => {
    const { user } = parse('?first+name=a+b&sum=1%2B1');
    expect(cells()).toEqual([
      ['first name', 'a bEncoded'],
      ['sum', '1+1Encoded'],
    ]);
    await user.click(screen.getByRole('checkbox', { name: /Show decoded values/ }));
    await user.click(within(rows()[0]).getByTitle(/^Copy /));
    expect(await navigator.clipboard.readText()).toBe('a+b');
  });
});

describe('texts', () => {
  it('names the copied parameter, whatever characters it has', async () => {
    const { user } = parse('?page=1&%24%26=2');
    await user.click(within(rows()[0]).getByTitle(/^Copy /));
    expect(toast.success).toHaveBeenLastCalledWith('Parameter "page" copied.');
    await user.click(within(rows()[1]).getByTitle(/^Copy /));
    expect(toast.success).toHaveBeenLastCalledWith('Parameter "$&" copied.');
  });

  it('explains that a query string without pairs has no parameters', () => {
    parse('?&&');
    expect(screen.getByText('No query parameters found.')).toBeTruthy();
  });

  it('names every copy button after what it copies', () => {
    parse('https://example.com/a?x=1&%24%26=2#top');
    expect(
      screen
        .getAllByTitle(/^Copy /)
        .map((button) => button.getAttribute('aria-label'))
    ).toEqual([
      'Copy Protocol',
      'Copy Host',
      'Copy Path',
      'Copy Fragment',
      'Copy query string',
      'Copy x',
      'Copy $&',
    ]);
  });

  it('puts one pair of parentheses around empty values', () => {
    parse('?=');
    expect(cells()).toEqual([['(empty)', '(empty)']]);
  });

  it('shows no translation key', () => {
    parse('https://example.com/?a=1');
    expect(screen.getByTitle('Copy query string')).toBeTruthy();
    expect(document.body.innerHTML).not.toContain('tool.urlParser.');
  });
});
