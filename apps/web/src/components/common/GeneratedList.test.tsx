import { screen, within } from '@testing-library/react';
import { toast } from 'sonner';
import { expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { GenerateButton } from './GenerateButton';
import { GeneratedList } from './GeneratedList';

const TEXTS = {
  title: 'IDs',
  copyMessage: 'Copied one',
  copyAllMessage: 'Copied all',
};

it('copies one value or all of them, one per line', async () => {
  const success = vi.spyOn(toast, 'success');
  const { user } = renderApp(
    <GeneratedList
      {...TEXTS}
      items={[{ value: 'aaa' }, { value: 'bbb', badge: { text: 'Strong', tone: 'success' } }]}
    />
  );
  const rows = screen.getAllByRole('listitem');
  expect(rows).toHaveLength(2);
  expect(within(rows[1]).getByText('Strong')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Copy 2' }));
  expect(await navigator.clipboard.readText()).toBe('bbb');
  expect(success).toHaveBeenLastCalledWith('Copied one');
  await user.click(screen.getByRole('button', { name: 'Copy All' }));
  expect(await navigator.clipboard.readText()).toBe('aaa\nbbb');
  expect(success).toHaveBeenLastCalledWith('Copied all');
});

it('does not number a single value', () => {
  renderApp(<GeneratedList {...TEXTS} items={[{ value: 'aaa' }]} />);
  expect(screen.getByRole('listitem').textContent).toBe('aaa');
  expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
});

it('generates with the button and the shortcut, but not with Enter alone', async () => {
  const onClick = vi.fn();
  const { user } = renderApp(
    <GenerateButton onClick={onClick}>Generate</GenerateButton>
  );
  await user.click(screen.getByRole('button', { name: 'Generate' }));
  expect(onClick).toHaveBeenCalledTimes(1);
  (document.activeElement as HTMLElement).blur();
  await user.keyboard('{Enter}');
  expect(onClick).toHaveBeenCalledTimes(1);
  await user.keyboard('{Control>}{Enter}{/Control}');
  expect(onClick).toHaveBeenCalledTimes(2);
  await user.keyboard('{Meta>}{Enter}{/Meta}');
  expect(onClick).toHaveBeenCalledTimes(3);
});
