import { act, fireEvent, screen, within } from '@testing-library/react';
import { Play } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { Badge } from './Badge';
import { Button } from './Button';
import { CopyButton } from './CopyButton';
import { Disclosure } from './Disclosure';
import { EmptyState } from './EmptyState';
import { Field } from './Field';
import { IconButton } from './IconButton';
import { Input, Textarea } from './Input';
import { ProgressBar } from './ProgressBar';
import { SegmentedControl } from './SegmentedControl';
import { Spinner } from './Spinner';
import { Tabs } from './Tabs';

const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });

describe('Button', () => {
  it('runs its action and does not send a form by accident', async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn();
    const { user } = renderApp(
      <form onSubmit={onSubmit}>
        <Button icon={Play} onClick={onClick}>
          Run
        </Button>
      </form>
    );
    await user.click(button('Run'));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('while loading ignores clicks, but keeps its name and the focus', async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    function Host() {
      const [isLoading, setIsLoading] = useState(false);
      return (
        <form onSubmit={onSubmit}>
          <Button
            type="submit"
            isLoading={isLoading}
            onClick={() => {
              onClick();
              setIsLoading(true);
            }}
          >
            Send
          </Button>
        </form>
      );
    }
    const { user } = renderApp(<Host />);
    expect(button('Send').hasAttribute('aria-busy')).toBe(false);
    await user.click(button('Send'));
    expect(button('Send').getAttribute('aria-busy')).toBe('true');
    expect(button('Send').getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(button('Send'));
    onSubmit.mockClear();
    await user.click(button('Send'));
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('can be disabled', async () => {
    const onClick = vi.fn();
    const { user } = renderApp(
      <Button disabled onClick={onClick}>
        Run
      </Button>
    );
    await user.click(button('Run'));
    expect(onClick).not.toHaveBeenCalled();
  });
});

it('IconButton has a name for screen readers and a text on hover', async () => {
  const onClick = vi.fn();
  const { user } = renderApp(<IconButton icon={Play} label="Run" onClick={onClick} />);
  expect(button('Run').title).toBe('Run');
  await user.tab();
  await user.keyboard('{Enter}');
  expect(onClick).toHaveBeenCalledOnce();
});

describe('CopyButton', () => {
  beforeEach(() => {
    vi.spyOn(toast, 'success').mockReturnValue(1);
    vi.spyOn(toast, 'error').mockReturnValue(1);
  });
  const hasCheck = (name: string) =>
    button(name).querySelector('.lucide-check') !== null;

  it('copies, says so and shows a check for two seconds', async () => {
    const { user } = renderApp(
      <CopyButton value="abc" label="Copy hash" message="Hash copied" />
    );
    expect(hasCheck('Copy hash')).toBe(false);
    await user.click(button('Copy hash'));
    expect(await navigator.clipboard.readText()).toBe('abc');
    expect(toast.success).toHaveBeenCalledWith('Hash copied');
    expect(hasCheck('Copy hash')).toBe(true);
  });

  it('counts the two seconds from the last copy', async () => {
    vi.useFakeTimers();
    renderApp(<CopyButton value="abc" />);
    const copy = () => act(async () => void fireEvent.click(button('Copy')));
    const wait = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));
    await copy();
    await wait(1500);
    await copy();
    await wait(1500);
    expect(hasCheck('Copy')).toBe(true);
    await wait(500);
    expect(hasCheck('Copy')).toBe(false);
  });

  it('reports a failure without a check', async () => {
    const { user } = renderApp(<CopyButton value="abc" hasText />);
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(button('Copy').textContent).toBe('Copy');
    await user.click(button('Copy'));
    expect(toast.error).toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(hasCheck('Copy')).toBe(false);
  });

  it('is disabled without a value or on request', () => {
    renderApp(
      <>
        <CopyButton value="" label="Empty" />
        <CopyButton value="old" label="Outdated" disabled />
      </>
    );
    expect(button('Empty').disabled).toBe(true);
    expect(button('Outdated').disabled).toBe(true);
  });
});

describe('Field', () => {
  const describedBy = (element: HTMLElement) =>
    document.getElementById(element.getAttribute('aria-describedby')!)!
      .textContent;

  it('connects the label and the hint with the control', async () => {
    const { user } = renderApp(
      <Field label="Address" hint="With https://">
        <Input placeholder="https://example.com" />
      </Field>
    );
    const input = screen.getByRole('textbox', { name: 'Address' });
    expect(describedBy(input)).toBe('With https://');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    await user.click(screen.getByText('Address'));
    expect(document.activeElement).toBe(input);
  });

  it('shows and announces an error in place of the hint', () => {
    renderApp(
      <Field label="Key" hint="PEM" error="Not a key">
        <Textarea />
      </Field>
    );
    const input = screen.getByRole('textbox', { name: 'Key' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(describedBy(input)).toBe('Not a key');
    expect(screen.queryByText('PEM')).toBeNull();
    expect(screen.getByText('Not a key').closest('[aria-live="polite"]')).toBeTruthy();
  });

  it('has a help button that is not part of the name of the control', async () => {
    const { user } = renderApp(
      <Field label="Key" help="Stays in your browser">
        <Input />
      </Field>
    );
    const input = screen.getByRole('textbox', { name: 'Key' });
    expect(input.hasAttribute('aria-describedby')).toBe(false);
    await user.click(button('Help Key'));
    expect(screen.getByRole('tooltip').textContent).toBe('Stays in your browser');
  });

  it('leaves controls outside of a field alone', () => {
    renderApp(<Input aria-label="Header name" size="sm" type="search" />);
    const input = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Header name' });
    expect(input.id).toBe('');
  });
});

it('SegmentedControl marks the current option and reports another choice', async () => {
  const onChange = vi.fn();
  const { user } = renderApp(
    <SegmentedControl
      label="Mode"
      options={[
        { value: 'encode', label: 'Encode', icon: <svg role="img" aria-label="lock" /> },
        { value: 'decode', label: 'Decode' },
        { value: 'verify', label: 'Verify', disabled: true },
      ]}
      value="encode"
      onChange={onChange}
      size="sm"
    />
  );
  const group = within(screen.getByRole('group', { name: 'Mode' }));
  expect(group.getByRole('img', { name: 'lock' })).toBeTruthy();
  expect(group.getByRole('button', { name: /Encode/, pressed: true })).toBeTruthy();
  expect(group.getByRole('button', { name: 'Decode', pressed: false })).toBeTruthy();
  await user.tab();
  await user.tab();
  await user.keyboard(' ');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('decode');
  await user.click(group.getByRole('button', { name: 'Verify' }));
  expect(onChange).toHaveBeenCalledOnce();
});

describe('Tabs', () => {
  function Host() {
    const [value, setValue] = useState('body');
    return (
      <Tabs
        label="Response"
        tabs={[
          { value: 'body', label: 'Body' },
          { value: 'headers', label: 'Headers', count: 2 },
          { value: 'raw', label: 'Raw' },
        ]}
        value={value}
        onChange={setValue}
        actions={<button>Copy</button>}
      >
        <button>{`in ${value}`}</button>
      </Tabs>
    );
  }
  const tab = (name: RegExp) => screen.getByRole('tab', { name });

  it('names the list and connects the tab with its panel', async () => {
    const { user } = renderApp(<Host />);
    expect(screen.getByRole('tablist', { name: 'Response' })).toBeTruthy();
    expect(tab(/Body/).getAttribute('aria-controls')).toBe(
      screen.getByRole('tabpanel', { name: 'Body' }).id
    );
    await user.click(tab(/Headers/));
    expect(tab(/Headers/).getAttribute('aria-selected')).toBe('true');
    expect(tab(/Headers/).textContent).toBe('Headers 2');
    expect(tab(/Body/).getAttribute('aria-selected')).toBe('false');
    expect(screen.getByRole('tabpanel', { name: /Headers/ }).textContent).toBe(
      'in headers'
    );
  });

  it('is one tab stop and moves with the arrow keys, Home and End', async () => {
    const { user } = renderApp(<Host />);
    await user.tab();
    expect(document.activeElement).toBe(tab(/Body/));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(tab(/Headers/));
    expect(tab(/Headers/).getAttribute('aria-selected')).toBe('true');
    await user.keyboard('{End}{ArrowRight}');
    expect(document.activeElement).toBe(tab(/Body/));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(tab(/Raw/));
    await user.keyboard('{Home}');
    expect(tab(/Body/).getAttribute('aria-selected')).toBe('true');
    await user.tab();
    expect(document.activeElement).toBe(button('Copy'));
    await user.tab();
    expect(document.activeElement).toBe(button('in body'));
  });
});

describe('Disclosure', () => {
  it('opens and closes with the keyboard', async () => {
    const { user } = renderApp(
      <Disclosure title="Advanced" headingLevel={3} summary={<Badge>2</Badge>}>
        Content
      </Disclosure>
    );
    const toggle = within(screen.getByRole('heading', { level: 3 })).getByRole('button');
    expect(toggle.textContent).toBe('Advanced 2');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Content')).toBeNull();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-controls')).toBe(screen.getByText('Content').id);
    await user.keyboard(' ');
    expect(screen.queryByText('Content')).toBeNull();
  });

  it('can start open, and leaves the state to its parent if asked', async () => {
    const onToggle = vi.fn();
    const { user } = renderApp(
      <>
        <Disclosure title="Own" defaultOpen>
          One
        </Disclosure>
        <Disclosure title="Parent" isOpen={false} onToggle={onToggle} actions={<button>On</button>}>
          Two
        </Disclosure>
      </>
    );
    expect(screen.getByText('One')).toBeTruthy();
    await user.click(button('Parent'));
    expect(onToggle).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.queryByText('Two')).toBeNull();
    await user.click(button('On'));
    expect(onToggle).toHaveBeenCalledOnce();
  });
});

describe('states', () => {
  it('Spinner says what is going on', () => {
    renderApp(
      <>
        <Spinner />
        <Spinner label="Reading file" />
      </>
    );
    expect(screen.getAllByRole('status').map((status) => status.textContent)).toEqual([
      'Loading',
      'Reading file',
    ]);
  });

  it.each([
    [41.6, '42'],
    [-5, '0'],
    [180, '100'],
  ])('ProgressBar reports %d as %s percent', (value, percent) => {
    renderApp(<ProgressBar label="Encoding" value={value} />);
    const bar = screen.getByRole('progressbar', { name: 'Encoding' });
    expect(bar.getAttribute('aria-valuenow')).toBe(percent);
    expect(screen.getByText(`${percent}%`)).toBeTruthy();
  });

  it('EmptyState offers what to do next', async () => {
    const onClick = vi.fn();
    const { user } = renderApp(
      <EmptyState icon={Play} action={<Button onClick={onClick}>Use an example</Button>}>
        Paste JSON to see it here.
      </EmptyState>
    );
    expect(screen.getByText('Paste JSON to see it here.')).toBeTruthy();
    await user.click(button('Use an example'));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
