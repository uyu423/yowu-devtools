import { fireEvent, screen, within } from '@testing-library/react';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { ConfirmDialog } from './ConfirmDialog';
import { Dialog } from './Dialog';
import { Drawer } from './Drawer';
import { Menu } from './Menu';

const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });
const dialog = (name?: string) => screen.queryByRole('dialog', { name });

describe.each([
  ['Dialog', Dialog],
  ['Drawer', Drawer],
])('%s', (_name, Overlay) => {
  function Host({ onClose }: { onClose?: () => void }) {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <>
        <button onClick={() => setIsOpen(true)}>open</button>
        <Overlay
          isOpen={isOpen}
          onClose={() => {
            onClose?.();
            setIsOpen(false);
          }}
          title="Presets"
          description="Saved in this browser"
          headerActions={<button>refresh</button>}
          footer={<button>save</button>}
        >
          <input aria-label="name" />
        </Overlay>
      </>
    );
  }

  it('is a modal with a name and a description that takes the focus', async () => {
    const { user } = renderApp(<Host />);
    expect(dialog()).toBeNull();
    await user.click(button('open'));
    const box = dialog('Presets')!;
    expect(box.getAttribute('aria-modal')).toBe('true');
    expect(
      document.getElementById(box.getAttribute('aria-describedby')!)!.textContent
    ).toBe('Saved in this browser');
    expect(screen.getByRole('heading', { level: 2, name: 'Presets' })).toBeTruthy();
    expect(document.activeElement).toBe(box);
  });

  it('keeps Tab inside', async () => {
    const { user } = renderApp(<Host />);
    await user.click(button('open'));
    await user.tab();
    expect(document.activeElement).toBe(button('refresh'));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(button('save'));
    await user.tab();
    expect(document.activeElement).toBe(button('refresh'));
    await user.tab();
    expect(document.activeElement).toBe(button('Close'));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText('name'));
  });

  it.each([
    ['Escape', (user: ReturnType<typeof renderApp>['user']) => user.keyboard('{Escape}')],
    ['the close button', (user) => user.click(button('Close'))],
    ['the backdrop', (user) => user.click(document.querySelector('.fixed.inset-0')!)],
  ] as [string, (user: ReturnType<typeof renderApp>['user']) => Promise<void>][])(
    'closes with %s and returns the focus',
    async (_way, close) => {
      const onClose = vi.fn();
      const { user } = renderApp(<Host onClose={onClose} />);
      await user.click(button('open'));
      await close(user);
      expect(onClose).toHaveBeenCalledOnce();
      expect(dialog()).toBeNull();
      expect(document.activeElement).toBe(button('open'));
    }
  );

  it('stays open when a selection of text ends on the backdrop', async () => {
    const { user } = renderApp(<Host />);
    await user.click(button('open'));
    const backdrop = document.querySelector('.fixed.inset-0')!;
    fireEvent.mouseDown(screen.getByLabelText('name'));
    fireEvent.mouseUp(backdrop);
    fireEvent.click(backdrop);
    expect(dialog('Presets')).not.toBeNull();
  });
});

it.each([
  ['a hidden file input', <input type="file" style={{ display: 'none' }} />],
  ['a control in a hidden area', <div style={{ display: 'none' }}><button>x</button></div>],
  ['an invisible control', <div style={{ visibility: 'hidden' }}><button>x</button></div>],
  ['a disabled button', <button disabled>x</button>],
  ['a button outside of the tab order', <button tabIndex={-1}>x</button>],
  ['an inert area', <div inert><button>x</button></div>],
])('Dialog keeps Tab inside if %s is at its start and end', async (_name, element) => {
  const { user } = renderApp(
    <>
      <Dialog
        isOpen
        onClose={() => {}}
        title="Presets"
        headerActions={<>{element}<button>first</button></>}
        footer={<><button>last</button>{element}</>}
      />
      <button>outside</button>
    </>
  );
  button('last').focus();
  await user.tab();
  expect(document.activeElement).toBe(button('first'));
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(button('last'));
});

it('Drawer can stand on the left', () => {
  renderApp(
    <Drawer isOpen side="left" title="Menu" closeLabel="Close menu" onClose={() => {}} />
  );
  expect(within(dialog('Menu')!).getByRole('button', { name: 'Close menu' })).toBeTruthy();
});

it('Dialog can give the focus to a chosen control', () => {
  function Host() {
    const ref = useRef<HTMLInputElement>(null);
    return (
      <Dialog isOpen onClose={() => {}} title="Search" size="lg" initialFocusRef={ref}>
        <input ref={ref} aria-label="term" />
      </Dialog>
    );
  }
  renderApp(<Host />);
  expect(document.activeElement).toBe(screen.getByLabelText('term'));
});

it('Dialog does not open the keyboard of a touch device by itself', () => {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: query === '(pointer: coarse)',
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList
  );
  function Host() {
    const ref = useRef<HTMLInputElement>(null);
    return (
      <Dialog isOpen onClose={() => {}} title="Search" initialFocusRef={ref}>
        <input ref={ref} aria-label="term" />
      </Dialog>
    );
  }
  renderApp(<Host />);
  expect(document.activeElement).toBe(dialog('Search'));
  vi.mocked(window.matchMedia).mockRestore();
});

describe('ConfirmDialog', () => {
  function Host({ onDelete }: { onDelete: () => void }) {
    const [isListOpen, setIsListOpen] = useState(true);
    const [isAsking, setIsAsking] = useState(false);
    const [count, setCount] = useState(2);
    return (
      <Dialog isOpen={isListOpen} onClose={() => setIsListOpen(false)} title="List">
        <button disabled={!count} onClick={() => setIsAsking(true)}>
          delete all
        </button>
        <ConfirmDialog
          isOpen={isAsking}
          title="Delete all presets?"
          message={`${count} presets are deleted.`}
          confirmLabel="Delete"
          onCancel={() => setIsAsking(false)}
          onConfirm={() => {
            onDelete();
            setCount(0);
            setIsAsking(false);
          }}
        />
      </Dialog>
    );
  }

  it('starts on the safe answer, and Enter there deletes nothing', async () => {
    const onDelete = vi.fn();
    const { user } = renderApp(<Host onDelete={onDelete} />);
    await user.click(button('delete all'));
    expect(within(dialog('Delete all presets?')!).getByText('2 presets are deleted.')).toBeTruthy();
    expect(document.activeElement).toBe(button('Cancel'));
    await user.keyboard('{Enter}');
    expect(dialog('Delete all presets?')).toBeNull();
    expect(onDelete).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button('delete all'));
  });

  it('closes alone with Escape, not the dialog under it', async () => {
    const { user } = renderApp(<Host onDelete={() => {}} />);
    await user.click(button('delete all'));
    await user.keyboard('{Escape}');
    expect(dialog('Delete all presets?')).toBeNull();
    expect(dialog('List')).not.toBeNull();
    await user.keyboard('{Escape}');
    expect(dialog()).toBeNull();
  });

  it('keeps the focus in the dialog under it when the opener is disabled', async () => {
    const onDelete = vi.fn();
    const { user } = renderApp(<Host onDelete={onDelete} />);
    await user.click(button('delete all'));
    await user.click(button('Delete'));
    expect(onDelete).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(dialog('List'));
  });
});

describe('Menu', () => {
  function renderMenu(props: Partial<Parameters<typeof Menu>[0]> = {}) {
    const onRename = vi.fn();
    const onDelete = vi.fn();
    const view = renderApp(
      <>
        <Menu
          label="More actions"
          items={[
            { label: 'Rename', onSelect: onRename },
            { label: 'Move', onSelect: () => {}, disabled: true },
            { label: 'Delete', onSelect: onDelete, isDanger: true },
          ]}
          {...props}
        />
        <button>next</button>
      </>
    );
    return { onRename, onDelete, ...view };
  }
  const trigger = () => button('More actions');
  const menu = () => screen.queryByRole('menu', { name: 'More actions' });
  const item = (name: string) => screen.getByRole('menuitem', { name });

  it('opens with the keyboard, moves past disabled items and runs one', async () => {
    const { user, onDelete } = renderMenu();
    expect(trigger().getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(item('Rename'));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('Delete'));
    await user.keyboard('{ArrowDown}{End}');
    expect(document.activeElement).toBe(item('Delete'));
    await user.keyboard('{Enter}');
    expect(onDelete).toHaveBeenCalledOnce();
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('closes with Escape without closing a dialog around it', async () => {
    const onClose = vi.fn();
    const { user } = renderApp(
      <Dialog isOpen onClose={onClose} title="History">
        <Menu label="More actions" items={[{ label: 'Rename', onSelect: () => {} }]} />
      </Dialog>
    );
    await user.click(trigger());
    await user.keyboard('a{Escape}');
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes with a click outside, a second click and Tab', async () => {
    const { user, onRename } = renderMenu();
    await user.click(trigger());
    await user.click(document.body);
    expect(menu()).toBeNull();
    await user.click(trigger());
    await user.click(trigger());
    expect(menu()).toBeNull();
    await user.click(trigger());
    await user.tab();
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(button('next'));
    expect(onRename).not.toHaveBeenCalled();
  });

  it('can show its name and can be disabled', async () => {
    const { user } = renderMenu({ hasText: true, disabled: true });
    expect(trigger().textContent).toBe('More actions');
    await user.click(trigger());
    expect(menu()).toBeNull();
  });
});
