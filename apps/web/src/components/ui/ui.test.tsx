import { act, fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { BetaBadge } from './BetaBadge';
import { Checkbox, CheckboxWithLabel } from './Checkbox';
import { NavigationProgress } from './NavigationProgress';
import { OptionLabel } from './OptionLabel';
import { RadioGroup } from './RadioGroup';
import { Select } from './Select';
import { Tooltip } from './Tooltip';

describe('Checkbox', () => {
  const checkbox = (name?: string) =>
    screen.getByRole<HTMLButtonElement>('checkbox', { name });

  it('toggles through its label', async () => {
    function Host() {
      const [checked, setChecked] = useState(false);
      return (
        <CheckboxWithLabel label="Sort keys" checked={checked} onChange={setChecked} />
      );
    }
    const { user } = renderApp(<Host />);
    expect(checkbox('Sort keys').getAttribute('aria-checked')).toBe('false');
    await user.click(screen.getByText('Sort keys'));
    expect(checkbox('Sort keys').getAttribute('aria-checked')).toBe('true');
    await user.click(checkbox('Sort keys'));
    expect(checkbox('Sort keys').getAttribute('aria-checked')).toBe('false');
  });

  it('reports the new value when updates run as a transition', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(
      <Checkbox checked onChange={onChange} useTransitionOnChange size="md" />
    );
    await user.click(checkbox());
    expect(onChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it.each([
    ['disabled', { disabled: true }, 'false'],
    ['loading', { isLoading: true }, 'true'],
  ])('cannot be changed while %s', async (_name, props, busy) => {
    const onChange = vi.fn();
    const { user } = renderApp(
      <CheckboxWithLabel label="Sort keys" checked onChange={onChange} {...props} />
    );
    expect(checkbox('Sort keys').disabled).toBe(true);
    expect(checkbox('Sort keys').getAttribute('aria-busy')).toBe(busy);
    await user.click(screen.getByText('Sort keys'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps its state visible while loading unchecked', () => {
    renderApp(<Checkbox checked={false} onChange={() => {}} isLoading />);
    expect(checkbox().getAttribute('aria-checked')).toBe('false');
    expect(checkbox().getAttribute('aria-busy')).toBe('true');
  });
});

describe('RadioGroup', () => {
  const options = [
    { value: 'a', label: 'First' },
    { value: 'b', label: 'Second' },
    { value: 'c', label: 'Third', disabled: true },
  ];

  it('marks the current option and reports another choice', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(
      <RadioGroup name="Order" value="a" onChange={onChange} options={options} />
    );
    expect(screen.getByRole('radiogroup', { name: 'Order' })).toBeTruthy();
    expect(
      screen.getByRole('radio', { name: 'First', checked: true })
    ).toBeTruthy();
    await user.click(screen.getByRole('radio', { name: 'Second' }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith('b');
    await user.click(screen.getByRole('radio', { name: 'Third' }));
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('can be disabled as a whole', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(
      <RadioGroup
        name="Order"
        value="a"
        onChange={onChange}
        options={options}
        orientation="vertical"
        size="md"
        disabled
      />
    );
    await user.click(screen.getByRole('radio', { name: 'Second' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Select', () => {
  const options = [
    { value: 'json', label: 'JSON' },
    { value: 'yaml', label: 'YAML' },
    { value: 'xml', label: 'XML', disabled: true },
  ];
  function renderSelect(props: Partial<Parameters<typeof Select>[0]> = {}) {
    const onChange = vi.fn();
    const view = renderApp(
      <>
        <Select value="json" onChange={onChange} options={options} {...props} />
        <p>Outside</p>
      </>
    );
    return { onChange, ...view };
  }
  const trigger = (name = 'JSON') => screen.getByRole('button', { name });
  const list = () => screen.queryByRole('listbox');

  it('chooses an option, closes and returns the focus', async () => {
    const { user, onChange } = renderSelect();
    await user.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('option', { selected: true }).textContent).toBe(
      'JSON'
    );
    await user.click(screen.getByRole('option', { name: 'YAML' }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith('yaml');
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('does not choose a disabled option', async () => {
    const { user, onChange } = renderSelect({ direction: 'up', size: 'md' });
    await user.click(trigger());
    await user.click(screen.getByRole('option', { name: 'XML' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(list()).not.toBeNull();
  });

  it('opens and closes with the keyboard', async () => {
    const { user } = renderSelect();
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    await user.keyboard('{ArrowDown}');
    expect(list()).not.toBeNull();
    await user.keyboard('{Escape}');
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    await user.keyboard('{Enter}');
    expect(list()).not.toBeNull();
    await user.keyboard(' ');
    expect(list()).toBeNull();
    await user.keyboard('x');
    expect(list()).toBeNull();
  });

  it('closes on a click outside', async () => {
    const { user, onChange } = renderSelect();
    await user.click(trigger());
    await user.click(screen.getByText('Outside'));
    expect(list()).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows the placeholder without a matching value', () => {
    renderSelect({ value: 'toml', placeholder: 'Pick a format' });
    expect(trigger('Pick a format')).toBeTruthy();
  });

  it('can show the value in a custom way', () => {
    renderSelect({ renderValue: (option) => `Format: ${option?.label}` });
    expect(trigger('Format: JSON')).toBeTruthy();
  });

  it('cannot be opened while disabled', async () => {
    const { user } = renderSelect({ disabled: true });
    await user.click(trigger());
    expect(list()).toBeNull();
  });
});

describe('Tooltip', () => {
  const TIP = { width: 200, height: 40 };
  let anchor: DOMRect;

  beforeEach(() => {
    vi.stubGlobal('innerWidth', 1000);
    vi.stubGlobal('innerHeight', 800);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        return this.classList.contains('fixed')
          ? new DOMRect(0, 0, TIP.width, TIP.height)
          : anchor;
      }
    );
  });

  type Props = Partial<Parameters<typeof Tooltip>[0]>;
  /** Hovers an element at (x, y), 100x20, and returns where the tip appears */
  function hoverAt(x: number, y: number, props: Props = {}) {
    anchor = new DOMRect(x, y, 100, 20);
    renderApp(
      <Tooltip content="Help" {...props}>
        <span>Target</span>
      </Tooltip>
    );
    fireEvent.mouseOver(screen.getByText('Target'));
    const { left, top } = screen.getByText('Help').style;
    return [parseFloat(left), parseFloat(top)];
  }

  it('appears on hover and disappears afterwards', async () => {
    anchor = new DOMRect(400, 400, 100, 20);
    const { user } = renderApp(
      <Tooltip content="Help" nowrap={false}>
        <span>Target</span>
      </Tooltip>
    );
    expect(screen.queryByText('Help')).toBeNull();
    await user.hover(screen.getByText('Target'));
    expect(screen.getByText('Help').style.visibility).toBe('visible');
    await user.unhover(screen.getByText('Target'));
    expect(screen.queryByText('Help')).toBeNull();
  });

  it.each<[string, number, number, Props, number[]]>([
    ['above, centered', 400, 400, {}, [350, 352]],
    ['below when there is no room above', 400, 10, {}, [350, 38]],
    ['below on request', 400, 400, { position: 'bottom' }, [350, 428]],
    ['left-aligned', 400, 400, { align: 'left' }, [400, 352]],
    ['right-aligned', 400, 400, { align: 'right' }, [300, 352]],
    ['inside the left screen edge', 0, 400, {}, [8, 352]],
    ['inside the right screen edge', 900, 400, {}, [792, 352]],
    ['to the right', 400, 400, { position: 'right' }, [508, 390]],
    ['to the left', 400, 400, { position: 'left' }, [192, 390]],
    ['left when the right has no room', 850, 400, { position: 'right' }, [642, 390]],
    ['right when the left has no room', 50, 400, { position: 'left' }, [158, 390]],
    ['inside the top screen edge', 400, 0, { position: 'right' }, [508, 8]],
    ['inside the bottom screen edge', 400, 780, { position: 'right' }, [508, 752]],
  ])('is placed %s', (_name, x, y, props, expected) => {
    expect(hoverAt(x, y, props)).toEqual(expected);
  });

  it('follows its target when the page scrolls', async () => {
    hoverAt(400, 400);
    anchor = new DOMRect(400, 300, 100, 20);
    fireEvent.scroll(window);
    await vi.waitFor(() =>
      expect(screen.getByText('Help').style.top).toBe('252px')
    );
  });
});

describe('OptionLabel', () => {
  it('explains the option on hover', async () => {
    const { user } = renderApp(
      <OptionLabel tooltip="Sorts object keys">Sort</OptionLabel>
    );
    const icon = screen.getByText('Sort').parentElement!.querySelector('svg')!;
    await user.hover(icon);
    expect(screen.getByText('Sorts object keys')).toBeTruthy();
  });
});

describe('BetaBadge', () => {
  it('explains itself in the current language', async () => {
    const { user } = renderApp(<BetaBadge showTooltip />, '/ko-KR/');
    await user.hover(screen.getByText('Beta'));
    expect(screen.getByText(/이 기능은 실험적이며/)).toBeTruthy();
  });

  it('shows no text in dot mode', () => {
    const { container } = renderApp(<BetaBadge dotOnly />);
    expect(container.textContent).toBe('');
    expect(container.childElementCount).toBe(1);
  });
});

describe('NavigationProgress', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  /** A link whose page appears after `delay` ms */
  function SlowLink({ delay }: { delay: number }) {
    const navigate = useNavigate();
    return (
      <a
        href="/json/"
        onClick={(event) => {
          event.preventDefault();
          setTimeout(() => navigate('/json/'), delay);
        }}
      >
        JSON
      </a>
    );
  }
  const follow = (delay: number) => {
    const view = renderApp(
      <>
        <NavigationProgress />
        <SlowLink delay={delay} />
      </>
    );
    const bar = () => view.container.querySelector('.nprogress-bar');
    expect(bar()).toBeNull();
    fireEvent.click(screen.getByText('JSON'));
    return { bar, ...view };
  };
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it('runs until a slow page appears, then fades out', async () => {
    const { bar, location } = follow(400);
    expect(bar()).not.toBeNull();
    await wait(350);
    expect(location().pathname).toBe('/');
    expect(bar()).not.toBeNull();

    await wait(100);
    await wait(50); // next animation frame
    expect(location().pathname).toBe('/json/');
    expect((bar() as HTMLElement).style.animationPlayState).toBe('paused');
    await wait(600);
    expect(bar()).toBeNull();
  });

  it('is removed at once after a fast navigation', async () => {
    const { bar, location } = follow(50);
    await wait(100);
    await wait(50); // next animation frame
    expect(location().pathname).toBe('/json/');
    expect(bar()).toBeNull();
  });
});
