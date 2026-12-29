import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { base64Tool } from '.';

vi.mock('@uiw/react-codemirror', () => ({
  default: ({
    value,
    onChange,
    editable,
    placeholder,
  }: {
    value: string;
    onChange: (value: string) => void;
    editable: boolean;
    placeholder?: string;
  }) => (
    <textarea
      aria-label={editable ? 'source' : 'result'}
      value={value}
      placeholder={placeholder}
      readOnly={!editable}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

const source = () => screen.getByLabelText<HTMLTextAreaElement>('source');
const result = () => screen.getByLabelText<HTMLTextAreaElement>('result');
const type = (value: string) => fireEvent.change(source(), { target: { value } });
const expectResult = (value: string) =>
  waitFor(() => expect(result().value).toBe(value));
const swapButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Input/Output Swap' });

describe('encoding', () => {
  // The first four are test vectors from RFC 4648, section 10
  it.each([
    ['f', 'Zg=='],
    ['fo', 'Zm8='],
    ['foo', 'Zm9v'],
    ['foobar', 'Zm9vYmFy'],
    ['한글', '7ZWc6riA'],
    ['😀', '8J+YgA=='],
  ])('encodes %s as UTF-8 Base64', async (input, expected) => {
    renderApp(<base64Tool.Component />);
    type(input);
    await expectResult(expected);
  });

  it('switches to the URL-safe alphabet without padding', async () => {
    const { user } = renderApp(<base64Tool.Component />);
    type('😀???');
    // bytes F0 9F 98 80 3F 3F 3F
    await expectResult('8J+YgD8/Pw==');

    await user.click(screen.getByRole('checkbox'));
    expect(result().value).toBe('8J-YgD8_Pw');
  });

  it('encodes input larger than one processing chunk without corruption', async () => {
    renderApp(<base64Tool.Component />);
    // 3 bytes per letter, so chunk borders fall inside characters
    type('가'.repeat(10_000));
    await expectResult('6rCA'.repeat(10_000));
  });
});

describe('decoding', () => {
  it.each([
    ['Zm9vYmFy', 'foobar'],
    ['7ZWc6riA', '한글'],
    ['8J+YgA==', '😀'],
    ['Zm9v\nYmFy', 'foobar'],
  ])('decodes %j', async (input, expected) => {
    const { user } = renderApp(<base64Tool.Component />);
    await user.click(screen.getByRole('button', { name: 'Decode' }));
    type(input);
    await expectResult(expected);
  });

  it.each([
    ['two missing padding characters', '8J-YgD8_Pw', '😀???'],
    ['one missing padding character', 'Zm8', 'fo'],
    ['no missing padding', 'Pz8_', '???'],
  ])('decodes URL-safe input with %s', async (_label, input, expected) => {
    const { user } = renderApp(<base64Tool.Component />);
    await user.click(screen.getByRole('button', { name: 'Decode' }));
    await user.click(screen.getByRole('checkbox'));
    type(input);
    await expectResult(expected);
  });

  it('rejects URL-safe characters while the option is off', async () => {
    const { user } = renderApp(<base64Tool.Component />);
    await user.click(screen.getByRole('button', { name: 'Decode' }));
    type('Pz8_');
    expect(await screen.findByText('Base64 conversion failed')).toBeTruthy();
    expect(result().value).toBe('');

    await user.click(screen.getByRole('checkbox'));
    expect(screen.queryByText('Base64 conversion failed')).toBeNull();
    expect(result().value).toBe('???');
  });

  it('reports text that is not Base64 and blocks the swap', async () => {
    const { user } = renderApp(<base64Tool.Component />);
    await user.click(screen.getByRole('button', { name: 'Decode' }));
    type('한글!');
    expect(await screen.findByText('Base64 conversion failed')).toBeTruthy();
    expect(swapButton().disabled).toBe(true);
  });
});

describe('decoding pasted or binary data', () => {
  async function decode(input: string, urlSafe = false) {
    const { user } = renderApp(<base64Tool.Component />);
    await user.click(screen.getByRole('button', { name: 'Decode' }));
    if (urlSafe) await user.click(screen.getByRole('checkbox'));
    type(input);
  }

  it.each([
    ['a trailing newline', '8J-YgD8_Pw\n', '😀???'],
    ['a Windows line break in the middle', 'Zm9v\r\nYg', 'foob'],
    ['padding followed by a newline', 'Zg==\n', 'f'],
  ])('decodes URL-safe input with %s', async (_label, input, expected) => {
    await decode(input, true);
    await expectResult(expected);
    expect(screen.queryByText('Base64 conversion failed')).toBeNull();
  });

  it('warns that bytes which are not UTF-8 were replaced', async () => {
    await decode('/wBh'); // FF 00 61
    await expectResult('\uFFFD\0a');
    expect(screen.getByRole('status').textContent).toMatch(/not valid UTF-8/);

    type('YWJj');
    await expectResult('abc');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('does not warn about a replacement character that is really in the text', async () => {
    await decode('77+9'); // EF BF BD, the UTF-8 form of U+FFFD
    await expectResult('\uFFFD');
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('actions', () => {
  it('names the input after the current mode', async () => {
    const { user } = renderApp(<base64Tool.Component />);
    expect(screen.getByText('Text Input')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Decode' }));
    expect(screen.getByText('Base64 Input')).toBeTruthy();
    expect(screen.getByPlaceholderText('Paste Base64 string...')).toBeTruthy();
  });

  it('round-trips text through two swaps', async () => {
    const { user } = renderApp(<base64Tool.Component />);
    type('한글');
    await expectResult('7ZWc6riA');

    await user.click(swapButton());
    expect(source().value).toBe('7ZWc6riA');
    await expectResult('한글');

    await user.click(swapButton());
    expect(source().value).toBe('한글');
    await expectResult('7ZWc6riA');
  });

  it('clears the input and the options on reset', async () => {
    const { user } = renderApp(<base64Tool.Component />);
    await user.click(screen.getByRole('checkbox'));
    type('foo');
    await expectResult('Zm9v');

    await user.click(screen.getByTitle('Reset Tool'));
    expect(source().value).toBe('');
    expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('false');
    await expectResult('');
  });
});
