import { act, fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { BetaBadge } from './BetaBadge';
import { Checkbox, CheckboxWithLabel } from './Checkbox';
import { Field } from './Field';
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
      <Checkbox checked onChange={onChange} useTransitionOnChange />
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

  it('explains itself without becoming part of its name or changing', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(
      <CheckboxWithLabel
        label="Sort keys"
        help="Alphabetical order"
        checked={false}
        onChange={onChange}
      />
    );
    expect(checkbox('Sort keys')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Help Sort keys' }));
    expect(screen.getByRole('tooltip').textContent).toBe('Alphabetical order');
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
      <RadioGroup label="Order" value="a" onChange={onChange} options={options} />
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
        label="Order"
        value="a"
        onChange={onChange}
        options={options}
        orientation="vertical"
        disabled
      />
    );
    await user.click(screen.getByRole('radio', { name: 'Second' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('is one tab stop whose arrow keys choose and skip disabled options', async () => {
    function Host() {
      const [value, setValue] = useState('b');
      return (
        <RadioGroup label="Order" value={value} onChange={setValue} options={options} />
      );
    }
    const { user } = renderApp(<Host />);
    const radio = (name: string) => screen.getByRole('radio', { name });
    await user.tab();
    expect(document.activeElement).toBe(radio('Second'));
    // Past the disabled third option to the first one
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(radio('First'));
    expect(radio('First').getAttribute('aria-checked')).toBe('true');
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(radio('Second'));
    await user.keyboard('{Home}');
    expect(radio('First').getAttribute('aria-checked')).toBe('true');
    await user.keyboard('{End}');
    expect(radio('Second').getAttribute('aria-checked')).toBe('true');
    await user.keyboard('{Control>}{ArrowUp}{/Control}');
    expect(document.activeElement).toBe(radio('Second'));
    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });

  it('can be reached without a chosen option', async () => {
    const { user } = renderApp(
      <RadioGroup label="Order" value="" onChange={() => {}} options={options} />
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'First' }));
  });

  it('explains the group and an option', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(
      <RadioGroup
        label="Order"
        help="How keys are sorted"
        value="a"
        onChange={onChange}
        options={[options[0], { ...options[1], help: 'Reversed' }]}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Help Order' }));
    expect(screen.getByRole('tooltip').textContent).toBe('How keys are sorted');
    await user.click(screen.getByRole('button', { name: 'Help Second' }));
    expect(screen.getByRole('tooltip').textContent).toBe('Reversed');
    await user.keyboard('{ArrowUp}');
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

  describe('keyboard', () => {
    const fruits = [
      { value: 'none', label: 'None', disabled: true },
      { value: 'apple', label: 'Apple' },
      { value: 'avocado', label: 'Avocado' },
      { value: 'banana', label: 'Banana', disabled: true },
      { value: 'blueberry', label: 'Blueberry' },
      { value: 'cherry', label: 'Cherry' },
      { value: 'all', label: 'All', disabled: true },
    ];
    const active = () => document.activeElement!.textContent;
    /** Focuses the closed list, which has "avocado" chosen */
    async function focusFruits(
      props: Partial<Parameters<typeof Select>[0]> = {}
    ) {
      const view = renderSelect({ value: 'avocado', options: fruits, ...props });
      await view.user.tab();
      return view;
    }

    it('starts at the current option and moves past disabled ones', async () => {
      const { user, onChange } = await focusFruits();
      await user.keyboard('{ArrowDown}');
      expect(active()).toBe('Avocado');
      expect(document.activeElement!.getAttribute('role')).toBe('option');
      await user.keyboard('{ArrowDown}');
      expect(active()).toBe('Blueberry');
      await user.keyboard('{ArrowUp}{ArrowUp}');
      expect(active()).toBe('Apple');
      await user.keyboard('{ArrowUp}');
      expect(active()).toBe('Apple');
      await user.keyboard('{End}');
      expect(active()).toBe('Cherry');
      await user.keyboard('{ArrowDown}');
      expect(active()).toBe('Cherry');
      await user.keyboard('{Home}');
      expect(active()).toBe('Apple');
      expect(onChange).not.toHaveBeenCalled();
    });

    it.each([
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])('opens and chooses with %s', async (_name, key) => {
      const { user, onChange } = await focusFruits();
      await user.keyboard(key);
      expect(active()).toBe('Avocado');
      await user.keyboard(`{ArrowDown}${key}`);
      expect(onChange).toHaveBeenCalledExactlyOnceWith('blueberry');
      expect(list()).toBeNull();
      expect(document.activeElement).toBe(trigger('Avocado'));
    });

    it.each([
      ['{ArrowUp}', 'Avocado'],
      ['{Home}', 'Apple'],
      ['{End}', 'Cherry'],
      ['c', 'Cherry'],
    ])('opens with %s at %s', async (key, expected) => {
      const { user } = await focusFruits();
      await user.keyboard(key);
      expect(document.activeElement!.getAttribute('role')).toBe('option');
      expect(active()).toBe(expected);
    });

    it('starts at the first usable option without a current one', async () => {
      const { user } = await focusFruits({ value: '', placeholder: 'Pick' });
      await user.keyboard('{ArrowDown}');
      expect(active()).toBe('Apple');
    });

    it('finds options by their first letters', async () => {
      const now = vi
        .spyOn(Event.prototype, 'timeStamp', 'get')
        .mockReturnValue(10_000);
      const { user } = await focusFruits({ value: 'cherry' });
      await user.keyboard('{Enter}');
      await user.keyboard('AV');
      expect(active()).toBe('Avocado');
      // A pause starts a new search
      now.mockReturnValue(12_000);
      await user.keyboard('b');
      expect(active()).toBe('Blueberry');
      // The same letter again goes through all matches
      now.mockReturnValue(14_000);
      await user.keyboard('a');
      expect(active()).toBe('Apple');
      await user.keyboard('a');
      expect(active()).toBe('Avocado');
      await user.keyboard('a');
      expect(active()).toBe('Apple');
      now.mockReturnValue(16_000);
      await user.keyboard('z');
      expect(active()).toBe('Apple');
    });

    it('finds a number with repeated digits', async () => {
      const numbers = ['1', '10', '11', '12'].map((n) => ({
        value: n,
        label: n,
      }));
      const { user } = await focusFruits({ value: '12', options: numbers });
      await user.keyboard('{Enter}');
      await user.keyboard('11');
      expect(active()).toBe('11');
    });

    it('ignores shortcuts and keys used by an input method', async () => {
      const { user, onChange } = await focusFruits();
      await user.keyboard('{Control>}c{/Control}');
      expect(list()).toBeNull();
      await user.keyboard('{Enter}');
      for (const key of ['ArrowDown', 'End', 'Escape', 'Enter', 'Tab', 'c']) {
        fireEvent.keyDown(document.activeElement!, { key, isComposing: true });
        fireEvent.keyDown(document.activeElement!, { key, keyCode: 229 });
      }
      expect(active()).toBe('Avocado');
      expect(list()).not.toBeNull();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('closes with Tab and moves on from the trigger', async () => {
      const onChange = vi.fn();
      const { user } = renderApp(
        <>
          <button>Before</button>
          <Select value="apple" onChange={onChange} options={fruits} />
          <button>After</button>
        </>
      );
      await user.click(trigger('Apple'));
      await user.tab();
      expect(list()).toBeNull();
      expect(document.activeElement).toBe(screen.getByText('After'));
      await user.click(trigger('Apple'));
      await user.tab({ shift: true });
      expect(document.activeElement).toBe(screen.getByText('Before'));
      expect(onChange).not.toHaveBeenCalled();
    });

    it('can be closed when no option is usable', async () => {
      const { user } = await focusFruits({
        value: 'none',
        options: [fruits[0]],
      });
      await user.keyboard('{Enter}');
      expect(list()).not.toBeNull();
      await user.keyboard('{ArrowDown}{End}n');
      expect(document.activeElement).toBe(trigger('None'));
      await user.keyboard('{Escape}');
      expect(list()).toBeNull();
    });
  });

  it('refers only to labels that exist', async () => {
    const { user, container } = renderSelect();
    await user.click(trigger());
    for (const element of container.querySelectorAll('[aria-labelledby]')) {
      for (const id of element.getAttribute('aria-labelledby')!.split(' ')) {
        expect(document.getElementById(id)).not.toBeNull();
      }
    }
    expect(screen.getByRole('listbox', { name: 'JSON' })).toBeTruthy();
  });

  it('is named by its label and the current value', async () => {
    const { user } = renderSelect({ label: 'Format' });
    await user.click(trigger('Format JSON'));
    expect(screen.getByRole('listbox', { name: 'Format' })).toBeTruthy();
  });

  it('takes its name and its error from the field around it', async () => {
    const { user } = renderApp(
      <Field label="Format" error="Not supported">
        <Select value="json" onChange={() => {}} options={options} />
      </Field>
    );
    const button = trigger('Format JSON');
    expect(button.getAttribute('aria-invalid')).toBe('true');
    expect(
      document.getElementById(button.getAttribute('aria-describedby')!)!
        .textContent
    ).toBe('Not supported');
    await user.click(screen.getByText('Format'));
    expect(screen.getByRole('listbox', { name: 'Format' })).toBeTruthy();
  });

  it('keeps Escape to itself only while open', async () => {
    const onEscape = vi.fn();
    window.addEventListener('keydown', onEscape);
    const { user } = renderSelect();
    await user.click(trigger());
    await user.keyboard('{Escape}');
    expect(onEscape).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onEscape).toHaveBeenCalledOnce();
    window.removeEventListener('keydown', onEscape);
  });

  it('shows the default placeholder in the current language', () => {
    renderApp(<Select value="" onChange={() => {}} options={options} />, '/ko-KR/');
    expect(trigger('선택...')).toBeTruthy();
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

  it('appears for a focused control and closes with Escape', async () => {
    anchor = new DOMRect(400, 400, 100, 20);
    const { user } = renderApp(
      <Tooltip content="Help">
        <button>Run</button>
      </Tooltip>
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByText('Run'));
    expect(screen.getByRole('tooltip').textContent).toBe('Help');
    await user.keyboard('a');
    expect(screen.queryByRole('tooltip')).not.toBeNull();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).toBeNull();

    await user.tab();
    await user.tab({ shift: true });
    expect(screen.queryByRole('tooltip')).not.toBeNull();
    await user.tab();
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('makes an icon without a control reachable and describes it', async () => {
    anchor = new DOMRect(400, 400, 100, 20);
    const { user } = renderApp(
      <Tooltip content="Help">
        <svg />
      </Tooltip>
    );
    await user.tab();
    const target = document.activeElement as HTMLElement;
    expect(target.querySelector('svg')).not.toBeNull();

    // jsdom only treats form controls as visibly focused
    vi.spyOn(target, 'matches').mockReturnValue(true);
    act(() => target.blur());
    act(() => target.focus());
    const id = target.getAttribute('aria-describedby')!;
    expect(document.getElementById(id)).toBe(screen.getByRole('tooltip'));
  });

  it('adds no second tab stop inside another control', async () => {
    anchor = new DOMRect(400, 400, 100, 20);
    const { user } = renderApp(
      <>
        <button>
          <Tooltip content="Help">
            <svg />
          </Tooltip>
          First
        </button>
        <button>Second</button>
      </>
    );
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByText('Second'));
  });

  it('stays hidden when a click moves the focus', () => {
    anchor = new DOMRect(400, 400, 100, 20);
    renderApp(
      <Tooltip content="Help">
        <button>Run</button>
      </Tooltip>
    );
    const button = screen.getByText('Run');
    // jsdom treats every focus as visible; browsers do not after a click
    const matches = vi.spyOn(button, 'matches').mockReturnValue(false);
    act(() => button.focus());
    expect(matches).toHaveBeenCalledWith(':focus-visible');
    expect(screen.queryByRole('tooltip')).toBeNull();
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
  const tip = () => screen.queryByRole('tooltip');

  it('explains the option by hover', async () => {
    const { user } = renderApp(
      <OptionLabel tooltip="Sorts object keys">Sort</OptionLabel>
    );
    const help = screen.getByRole('button', { name: 'Help Sort' });
    await user.hover(help);
    expect(tip()!.textContent).toBe('Sorts object keys');
    await user.unhover(help);
    expect(tip()).toBeNull();
  });

  it('keeps the explanation open after a click, as on a touch screen', async () => {
    const onEscape = vi.fn();
    document.addEventListener('keydown', onEscape);
    const { user } = renderApp(
      <>
        <OptionLabel tooltip="Sorts object keys">Sort</OptionLabel>
        <p>Elsewhere</p>
      </>
    );
    const help = screen.getByRole('button', { name: 'Help Sort' });
    await user.click(help);
    await user.unhover(help);
    expect(tip()).not.toBeNull();
    await user.click(screen.getByText('Elsewhere'));
    expect(tip()).toBeNull();

    await user.click(help);
    await user.click(help);
    expect(tip()).toBeNull();

    // Closing it must not also close a dialog around it
    await user.click(help);
    await user.keyboard('{Escape}');
    expect(tip()).toBeNull();
    expect(onEscape).not.toHaveBeenCalled();
    document.removeEventListener('keydown', onEscape);
  });
});

describe('BetaBadge', () => {
  it('explains itself in the current language', async () => {
    const { user } = renderApp(<BetaBadge showTooltip />, '/ko-KR/');
    await user.click(screen.getByRole('button', { name: /Beta/ }));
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
