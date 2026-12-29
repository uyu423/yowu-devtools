import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildToolStateKey } from '@/lib/storageKeys';
import { stubDirectWorker } from '@/test/directWorker';
import { renderApp } from '@/test/renderApp';
import { propertiesYamlTool } from '.';
import { convert } from './convert';

vi.mock('@uiw/react-codemirror', () => ({
  default: (props: {
    value: string;
    onChange: (value: string) => void;
    editable: boolean;
  }) => (
    <textarea
      aria-label={props.editable ? 'source' : 'output'}
      value={props.value}
      readOnly={!props.editable}
      onChange={(event) => props.onChange(event.target.value)}
    />
  ),
}));

const field = (name: string) =>
  screen.getByLabelText<HTMLTextAreaElement>(name).value;
const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });
const alert = () => screen.getByRole('alert');
const issues = () =>
  screen.queryAllByRole('listitem').map((item) => item.textContent);

/** Opens the tool with a saved state, which it converts without a pause */
function open(state: object, path?: string) {
  localStorage.setItem(
    buildToolStateKey('properties-yaml'),
    JSON.stringify({ state, updatedAt: 0 })
  );
  return renderApp(<propertiesYamlTool.Component />, path);
}
const openYaml = (source: string, path?: string) =>
  open({ source, direction: 'yaml2properties' }, path);

beforeEach(() => stubDirectWorker(convert));

it('converts in both directions with the options of each', async () => {
  const { user } = open({ source: 'a.b=é' });
  expect(field('output')).toBe('a:\n  b: é\n');
  await user.click(button('Indent 2 spaces'));
  await user.click(screen.getByRole('option', { name: '4 spaces' }));
  await waitFor(() => expect(field('output')).toBe('a:\n    b: é\n'));

  await waitFor(() => expect(button('Swap input and result').disabled).toBe(false));
  await user.click(button('Swap input and result'));
  expect(field('source')).toBe('a:\n    b: é\n');
  await waitFor(() => expect(field('output')).toBe('a.b=\\u00E9\n'));
  expect(screen.queryByText('Indent')).toBeNull();
  expect(issues()).toEqual([]);
  const checkbox = screen.getByRole('checkbox', { name: 'Write \\uXXXX' });
  expect(checkbox.getAttribute('aria-checked')).toBe('true');
  await user.click(checkbox);
  await waitFor(() => expect(field('output')).toBe('a.b=é\n'));
  expect(issues()).toEqual([
    'Line 2: This is the first line with letters outside ASCII. Spring Boot reads .properties files as ISO-8859-1 by default, so your program gets other letters. Turn on “Write \\uXXXX” to avoid this.',
  ]);

  await waitFor(() => expect(button('Swap input and result').disabled).toBe(false));
  await user.click(button('Swap input and result'));
  expect(field('source')).toBe('a.b=é\n');
  await waitFor(() =>
    expect(issues()).toEqual([
      'Line 1: This is the first line with letters outside ASCII. Spring Boot reads .properties files as ISO-8859-1 by default, so your program gets other letters today. The YAML has the text as you see it.',
    ])
  );
});

it('keeps the choice to write other letters as they are', () => {
  open({ source: 'a: é', direction: 'yaml2properties', asciiOnly: false });
  expect(field('output')).toBe('a=é\n');
  expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('false');
});

it('changes only the direction with the buttons above', async () => {
  const { user } = open({ source: 'a: 1' });
  await user.click(button('YAML → Properties'));
  await waitFor(() => expect(field('output')).toBe('a=1\n'));
  expect(field('source')).toBe('a: 1');
});

describe('warnings', () => {
  it('shows how values are read', () => {
    openYaml('a: 0123\nb: ~\nc: 1.50\nd: 2026-01-02\n1: x');
    expect(issues()).toEqual([
      'Line 1: a: Spring Boot (YAML 1.1) reads 0123 as 83, but YAML 1.2 reads 123. Use quotes to keep the text.',
      'Line 2: b: ~ is read as "". Use quotes to keep the text.',
      'Line 3: c: 1.50 is read as 1.5. Use quotes to keep the text.',
      'Line 4: d: Spring Boot reads 2026-01-02 as text, but other YAML 1.1 parsers read a date.',
      'Line 5: The key 1 is not text, so Spring calls it [1]. Use quotes to keep the name.',
    ]);
    expect(field('output')).toContain('a=83\n');
  });

  it('describes every other kind', () => {
    openYaml(
      [
        'a: &x {b: 1}', 'c: *x', 'd: {<<: *x}', 'e: []', 'f: {}', 'g: 1', 'g: 2',
        'g.h: 3', '---', '# note', 'i: 1',
      ].join('\n')
    );
    expect(issues()).toEqual([
      'Line 2: c: The alias *x is replaced by a copy of its data.',
      'Line 3: The merge key << is replaced by copies of its data.',
      'Line 4: e: Properties have no empty list. Spring reads this as an empty value.',
      'Line 5: f: Properties have no empty map. Spring reads this as an empty value.',
      'Line 7: g is defined more than once in the same map. Spring Boot does not start with this YAML. The result has the last value.',
      'Line 8: g has a value and is also the parent of other keys. Spring may not bind both.',
      'Line 11: The comments of i were moved below it, because Spring Boot ignores a separator next to a comment.',
    ]);
  });

  it('says that the last of equal properties counts', () => {
    open({ source: 'a=1\na=2' });
    expect(issues()).toEqual([
      'Line 2: a is defined more than once. The last value is used.',
    ]);
    expect(field('output')).toBe('a: 2\n');
  });

  it('describes problems of properties', () => {
    open({
      source: 'a[1]=1\nb[0]=1\nb.c=1\n#\n#---\nd=1',
    }, '/ko-KR/properties-yaml/');
    expect(issues()).toHaveLength(3);
    for (const [index, name] of ['a', 'b', '---'].entries()) {
      expect(issues()[index]).toContain(name);
      expect(issues()[index]).toMatch(/^\d번째 줄: .*[가-힣]/);
    }
  });

  it('shortens long values', () => {
    openYaml(`a: 1${'0'.repeat(80)}.0`);
    expect(issues()[0]).toContain(`1${'0'.repeat(59)}… is read as 1.0E80`);
  });
});

describe('errors', () => {
  it.each([
    ['- a', 'Line 1: Spring expects keys at the top'],
    ['? [a]\n: 1', 'Line 1: A key must be text or a number'],
    ['a: *x', 'Line 1: *x does not lead to usable data'],
    ['a: !x 1', 'Line 1: The tag !x is not supported'],
    ['a: 1\nb: "', 'Line 2: Missing closing "quote'],
  ])('explains %j', (source, text) => {
    openYaml(source);
    expect(alert().textContent).toContain('The text could not be converted');
    expect(alert().textContent).toContain(text);
    expect(field('output')).toBe('');
    expect(button('Copy').disabled).toBe(true);
    expect(button('Download').disabled).toBe(true);
    expect(button('Swap input and result').disabled).toBe(true);
  });

  it('explains a wrong escape in properties', () => {
    open({ source: 'a=\\uzz' });
    expect(alert().textContent).toContain('Line 1: \\uzz is not complete');
  });

  it('shows none for blank input', () => {
    open({ source: ' ' });
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

it('takes a file dropped on the input', async () => {
  const { container } = renderApp(<propertiesYamlTool.Component />);
  const file = new File([''], 'a.properties');
  file.text = () => Promise.resolve('b=2');
  fireEvent.drop(container.querySelector('textarea, .cm-content')!, {
    dataTransfer: { types: ['Files'], files: [file] },
  });
  await waitFor(() => expect(field('output')).toBe('b: 2\n'));
});

it('opens a file, copies and downloads', async () => {
  const { container, user } = renderApp(<propertiesYamlTool.Component />);
  const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  expect(input.accept).toBe('.properties,.txt');
  const file = new File([''], 'a.properties');
  file.text = () => Promise.resolve('a=1');
  await user.upload(input, file);
  await waitFor(() => expect(button('Copy').disabled).toBe(false));
  await user.click(button('Copy'));
  expect(await navigator.clipboard.readText()).toBe('a: 1\n');

  const names: string[] = [];
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    names.push(this.download);
  });
  await user.click(button('Download'));
  expect(names).toEqual(['application.yaml']);
});
