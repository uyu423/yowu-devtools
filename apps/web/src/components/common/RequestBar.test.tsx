import { fireEvent, screen } from '@testing-library/react';
import { Send } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { HTTP_METHODS } from '@/lib/http/editableRequest';
import { renderApp } from '@/test/renderApp';
import { RequestBar } from './RequestBar';
import { RunButton } from './RunButton';

type BarProps = Partial<Parameters<typeof RequestBar<string>>[0]>;

function setup(props: BarProps = {}, entry = '/') {
  const onMethodChange = vi.fn();
  const onChange = vi.fn();
  const view = renderApp(
    <RequestBar<string>
      methods={HTTP_METHODS}
      method="GET"
      onMethodChange={onMethodChange}
      value=""
      onChange={onChange}
      action={<button>Go</button>}
      {...props}
    />,
    entry
  );
  return { ...view, onMethodChange, onChange };
}

describe('RequestBar', () => {
  it('names the method and the address and reports both', async () => {
    const { user, onMethodChange, onChange } = setup();
    await user.click(screen.getByRole('button', { name: 'Method GET' }));
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'HEAD',
      'OPTIONS',
    ]);
    await user.click(screen.getByRole('option', { name: 'PATCH' }));
    expect(onMethodChange).toHaveBeenCalledExactlyOnceWith('PATCH');
    fireEvent.change(screen.getByRole('textbox', { name: 'URL' }), {
      target: { value: 'https://api.test' },
    });
    expect(onChange).toHaveBeenCalledExactlyOnceWith('https://api.test');
  });

  it('can name the field differently', () => {
    setup({ label: 'Path' });
    expect(screen.getByRole('textbox', { name: 'Path' })).toBeTruthy();
  });

  it('leaves pasted text to the tool that asks for it', async () => {
    const onPaste = vi.fn();
    const { user, onChange } = setup({ onPaste });
    await user.click(screen.getByRole('textbox'));
    await user.paste('curl https://api.test');
    expect(onPaste).toHaveBeenCalledExactlyOnceWith('curl https://api.test');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('connects the error with the field', () => {
    setup({ error: 'Not a URL' });
    const field = screen.getByRole('textbox', { name: 'URL' });
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(
      document.getElementById(field.getAttribute('aria-describedby')!)!.textContent
    ).toBe('Not a URL');
  });

  it('locks both fields but not the action', () => {
    setup({ disabled: true });
    expect(screen.getByRole('textbox')).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Method GET' })).toHaveProperty(
      'disabled',
      true
    );
    expect(screen.getByRole('button', { name: 'Go' })).toHaveProperty(
      'disabled',
      false
    );
  });
});

describe('Enter in the address', () => {
  const address = () => screen.getByRole('textbox', { name: 'URL' });

  it('commits and then runs the main action', async () => {
    const calls: string[] = [];
    const { user } = setup({
      onCommit: () => calls.push('commit'),
      onSubmit: () => calls.push('submit'),
    });
    await user.click(address());
    await user.keyboard('{Enter}');
    expect(calls).toEqual(['commit', 'submit']);
  });

  it.each([
    ['while an input method composes', { isComposing: true }],
    ['with Ctrl, which is the shortcut of the tool', { ctrlKey: true }],
  ])('does nothing %s', (_, more) => {
    const onSubmit = vi.fn();
    setup({ onSubmit });
    fireEvent.keyDown(address(), { key: 'Enter', ...more });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('gives the pasted text without the spaces around it', async () => {
    const onPaste = vi.fn();
    const { user } = setup({ onPaste });
    await user.click(address());
    await user.paste('  https://api.test/a \n');
    expect(onPaste).toHaveBeenCalledExactlyOnceWith('https://api.test/a');
  });
});

describe('RunButton', () => {
  it('starts, turns into Stop and keeps the focus', async () => {
    const onStop = vi.fn();
    function Host() {
      const [isRunning, setIsRunning] = useState(false);
      return (
        <RunButton
          label="Send"
          icon={Send}
          isRunning={isRunning}
          onRun={() => setIsRunning(true)}
          onStop={onStop}
        />
      );
    }
    const { user } = renderApp(<Host />);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    const stop = screen.getByRole('button', { name: 'Stop' });
    expect(document.activeElement).toBe(stop);
    expect(onStop).not.toHaveBeenCalled();
    await user.click(stop);
    expect(onStop).toHaveBeenCalledOnce();
  });
});
