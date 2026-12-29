import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { urlTool } from '.';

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
const swapButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Input/Output Swap' });

it('renders the tool inside the app providers', () => {
  renderApp(<urlTool.Component />, '/url/');
  expect(screen.getByText('URL Encoder & Decoder')).toBeTruthy();
});

describe('encoding', () => {
  it.each([
    ['reserved characters', 'a=1&b=/?#', 'a%3D1%26b%3D%2F%3F%23'],
    ['Korean and accented letters', '한글 ü', '%ED%95%9C%EA%B8%80%20%C3%BC'],
    ['an emoji outside the BMP', '😀', '%F0%9F%98%80'],
    ['a literal plus sign', '1+1', '1%2B1'],
  ])('percent-encodes %s as UTF-8', async (_label, input, expected) => {
    renderApp(<urlTool.Component />);
    type(input);
    await waitFor(() => expect(result().value).toBe(expected));
  });

  it('writes spaces as plus signs only when the option is on', async () => {
    const { user } = renderApp(<urlTool.Component />);
    type('a b+c');
    await waitFor(() => expect(result().value).toBe('a%20b%2Bc'));

    await user.click(screen.getByRole('checkbox'));
    expect(result().value).toBe('a+b%2Bc');
  });
});

it('names the direction that failed', async () => {
  const { user } = renderApp(<urlTool.Component />);
  type('\uD83D'); // half of an emoji cannot be written as UTF-8
  expect(await screen.findByText('Encoding failed')).toBeTruthy();
  expect(screen.queryByText('Decoding failed')).toBeNull();

  await user.click(screen.getByRole('button', { name: 'Decode' }));
  type('100%');
  expect(await screen.findByText('Decoding failed')).toBeTruthy();
  expect(screen.queryByText('Encoding failed')).toBeNull();
});

describe('decoding', () => {
  it('keeps plus signs unless they stand for spaces', async () => {
    const { user } = renderApp(<urlTool.Component />);
    await user.click(screen.getByRole('button', { name: 'Decode' }));
    type('a%2Bb+c%20%ED%95%9C');
    await waitFor(() => expect(result().value).toBe('a+b+c 한'));

    await user.click(screen.getByRole('checkbox'));
    expect(result().value).toBe('a+b c 한');
  });

  it.each(['100%', '%E0%A4%A', '%FF'])(
    'reports malformed input %s and recovers once it is fixed',
    async (input) => {
      const { user } = renderApp(<urlTool.Component />);
      await user.click(screen.getByRole('button', { name: 'Decode' }));
      type(input);

      expect(await screen.findByText('Decoding failed')).toBeTruthy();
      expect(result().value).toBe('');
      expect(swapButton().disabled).toBe(true);

      type('ok%21');
      await waitFor(() => expect(result().value).toBe('ok!'));
      expect(screen.queryByText('Decoding failed')).toBeNull();
    }
  );
});

describe('actions', () => {
  it('swaps the result into the input and flips the mode both ways', async () => {
    const { user } = renderApp(<urlTool.Component />);
    expect(swapButton().disabled).toBe(true);
    type('a b');
    await waitFor(() => expect(result().value).toBe('a%20b'));

    await user.click(swapButton());
    expect(source().value).toBe('a%20b');
    await waitFor(() => expect(result().value).toBe('a b'));

    await user.click(swapButton());
    expect(source().value).toBe('a b');
    await waitFor(() => expect(result().value).toBe('a%20b'));
  });

  it('copies the result', async () => {
    const { user } = renderApp(<urlTool.Component />);
    type('é');
    await waitFor(() => expect(result().value).toBe('%C3%A9'));
    await user.click(screen.getByTitle('Copy'));
    expect(await navigator.clipboard.readText()).toBe('%C3%A9');
  });

  it('restores the input after a reload and clears it on reset', async () => {
    const first = renderApp(<urlTool.Component />);
    type('kept');
    first.unmount();

    const { user } = renderApp(<urlTool.Component />);
    expect(source().value).toBe('kept');

    await user.click(screen.getByTitle('Reset Tool'));
    expect(source().value).toBe('');
    await waitFor(() => expect(result().value).toBe(''));
  });
});
