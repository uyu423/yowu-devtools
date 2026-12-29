import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import type { HttpMethod } from '../types';
import { CollapsibleSection } from './CollapsibleSection';
import { MethodSelector } from './MethodSelector';
import { SendButton } from './SendButton';
import { UrlInput } from './UrlInput';

describe('MethodSelector', () => {
  it('offers all HTTP methods and reports the chosen one', async () => {
    const onChange = vi.fn<(method: HttpMethod) => void>();
    render(<MethodSelector value="GET" onChange={onChange} />);
    expect(
      screen.getAllByRole('option').map((option) => option.textContent)
    ).toEqual(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);
    expect(screen.getByRole('combobox')).toHaveProperty('value', 'GET');

    await userEvent.selectOptions(screen.getByRole('combobox'), 'PATCH');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('PATCH');
  });

  it('cannot be changed while disabled', async () => {
    const onChange = vi.fn();
    render(<MethodSelector value="GET" onChange={onChange} disabled />);
    await userEvent.selectOptions(screen.getByRole('combobox'), 'POST');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('UrlInput', () => {
  it('reports typed text', () => {
    const onChange = vi.fn();
    render(<UrlInput value="" onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'https://a.test' },
    });
    expect(onChange).toHaveBeenCalledExactlyOnceWith('https://a.test');
  });

  it('hands pasted text to the paste handler instead of inserting it', async () => {
    const onChange = vi.fn();
    const onPaste = vi.fn();
    render(<UrlInput value="" onChange={onChange} onPaste={onPaste} />);
    await userEvent.click(screen.getByRole('textbox'));
    await userEvent.paste('curl https://a.test');
    expect(onPaste).toHaveBeenCalledExactlyOnceWith('curl https://a.test');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('pastes normally without a paste handler', async () => {
    const onChange = vi.fn();
    render(<UrlInput value="" onChange={onChange} />);
    await userEvent.click(screen.getByRole('textbox'));
    await userEvent.paste('https://a.test');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('https://a.test');
  });
});

describe('SendButton', () => {
  it.each(['direct', 'extension'] as const)('sends in %s mode', async (mode) => {
    const onClick = vi.fn();
    renderApp(<SendButton onClick={onClick} mode={mode} />);
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('shows the keyboard shortcut on hover', async () => {
    renderApp(<SendButton onClick={() => {}} />);
    await userEvent.hover(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Ctrl+Enter')).toBeTruthy();
  });

  it('does not send while disabled', async () => {
    const onClick = vi.fn();
    renderApp(<SendButton onClick={onClick} disabled />);
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('becomes a cancel button while loading', async () => {
    const onClick = vi.fn();
    const onCancel = vi.fn();
    renderApp(<SendButton onClick={onClick} onCancel={onCancel} isLoading />);
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('CollapsibleSection', () => {
  it('shows its content only when open', () => {
    const section = (isOpen: boolean) => (
      <CollapsibleSection title="Headers" count={0} isOpen={isOpen} onToggle={() => {}}>
        content
      </CollapsibleSection>
    );
    const { rerender } = render(section(true));
    expect(screen.getByText('content')).toBeTruthy();
    rerender(section(false));
    expect(screen.queryByText('content')).toBeNull();
    expect(screen.getByRole('button', { name: /^Headers ?\(0\)$/ })).toBeTruthy();
  });

  it('asks to be toggled and shows no count when none is given', async () => {
    const onToggle = vi.fn();
    render(
      <CollapsibleSection title="Headers" isOpen={false} onToggle={onToggle}>
        content
      </CollapsibleSection>
    );
    await userEvent.click(screen.getByRole('button', { name: 'Headers' }));
    expect(onToggle).toHaveBeenCalledOnce();
  });
});
