import { EditorView } from '@codemirror/view';
import { act, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, expect, it, vi } from 'vitest';
import { decodeSharePayload } from '@/lib/shareUrl';
import { buildToolStateKey, SESSION_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { curlParserTool } from '.';

const WAIT = { timeout: 5000 };
const COMMAND = `curl -L -k -X PUT 'https://a.dev/%ED%95%9C?page=2' \\
  -H 'Content-Type: application/json' \\
  -b 'sid=abc' \\
  -d '{"n":1}'`;
const saved = () => JSON.parse(localStorage.getItem(buildToolStateKey('curl-parser'))!).state;

function setup(input?: string, path = '/curl/') {
  return renderApp(<curlParserTool.Component />, {
    pathname: path,
    state: input === undefined ? null : { tool: 'curl-parser', input },
  });
}
function type(container: HTMLElement, text: string) {
  const view = EditorView.findFromDOM(container.querySelector<HTMLElement>('.cm-editor')!)!;
  act(() => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } }));
}

beforeEach(() => {
  vi.spyOn(toast, 'success');
});

it('breaks a pasted command into its parts', async () => {
  const { container } = setup();
  expect(screen.getByText('Paste a cURL command to parse and visualize')).toBeTruthy();
  type(container, COMMAND);
  expect(await screen.findByText('Request Summary', {}, WAIT)).toBeTruthy();
  expect(screen.queryByText('Paste a cURL command to parse and visualize')).toBeNull();
  expect(screen.getByText('PUT')).toBeTruthy();
  expect(screen.getByRole('row', { name: /^page 2/ })).toBeTruthy();
  expect(screen.getByRole('row', { name: /^Content-Type application\/json/ })).toBeTruthy();
  expect(screen.getByRole('row', { name: /^sid abc/ })).toBeTruthy();
  expect(screen.getByText('Body (json)')).toBeTruthy();
  expect(screen.getByText('{"n":1}')).toBeTruthy();
  expect(screen.getByText('-L:')).toBeTruthy();
  expect(screen.getByText('Code: INSECURE_TLS')).toBeTruthy();
  expect(saved().input).toBe(COMMAND);
});

it('shows only the summary for a bare URL', () => {
  setup('curl https://a.dev/');
  expect(screen.getByText('GET')).toBeTruthy();
  for (const section of [/Query Parameters/, /^Headers/, /^Cookies/, /^Body/, /^cURL Options/, /^Warnings/]) {
    expect(screen.queryByText(section)).toBeNull();
  }
});

it('switches the URL between readable and original form', async () => {
  const { user } = setup("curl 'https://a.dev/%ED%95%9C'");
  expect(screen.getByText('https://a.dev/한')).toBeTruthy();
  await user.click(screen.getByRole('checkbox'));
  expect(screen.getByText('https://a.dev/%ED%95%9C')).toBeTruthy();
  expect(saved().displayOptions.urlDecodeInDisplay).toBe(false);
});

it('decodes query values once, whichever way the URL is shown', async () => {
  const { user } = setup("curl 'https://a.dev/?rate=100%2525'");
  expect(screen.getByRole('row', { name: /^rate/ }).textContent).toBe('rate100%25');
  await user.click(screen.getByRole('checkbox'));
  expect(screen.getByRole('row', { name: /^rate/ }).textContent).toBe('rate100%25');
});

it('explains why a text cannot be parsed and recovers', async () => {
  const { container } = setup('wget https://a.dev');
  expect(screen.getByText('Failed to parse cURL command')).toBeTruthy();
  expect(screen.getByText(/must start with "curl"/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Open in API Tester' })).toBeNull();
  type(container, 'curl https://a.dev/ok');
  expect(await screen.findByText('https://a.dev/ok', { selector: 'span' }, WAIT)).toBeTruthy();
  expect(screen.queryByText('Failed to parse cURL command')).toBeNull();
});

it('hands the request to API Tester in the current language', async () => {
  const { user, location } = setup(
    `curl -X PATCH 'https://a.dev/x?page=2' -H 'Content-Type: application/json' -d '{"n":1}'`,
    '/ja-JP/curl/'
  );
  await user.click(
    screen.getAllByRole('button').find((button) => button.textContent?.includes('API Tester'))!
  );
  expect(location().pathname).toBe('/ja-JP/api-tester/');
  expect(JSON.parse(sessionStorage.getItem(SESSION_KEYS.apiTester.fromCurl)!)).toMatchObject({
    method: 'PATCH',
    url: 'https://a.dev/x?page=2',
    queryParams: [{ key: 'page', value: '2', enabled: true }],
    headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
    body: { kind: 'json', text: '{"n":1}' },
  });
});

it('shares the command and the display options', async () => {
  const { user } = setup('curl https://a.dev/');
  await user.click(screen.getByTitle('Share State'));
  await user.click(screen.getByRole('button', { name: 'Copy Link' }));
  await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Share link copied.'));
  const url = new URL(await navigator.clipboard.readText());
  const payload = new URLSearchParams(url.hash.slice(1)).get('d')!;
  expect(decodeSharePayload(payload, 'curl-parser')).toMatchObject({
    input: 'curl https://a.dev/',
    displayOptions: { urlDecodeInDisplay: true },
  });
});

it('returns to the empty state on reset', async () => {
  const { user } = setup('curl https://a.dev/');
  await user.click(screen.getByTitle('Reset Tool'));
  expect(saved().input).toBe('');
  expect(
    await screen.findByText('Paste a cURL command to parse and visualize', {}, WAIT)
  ).toBeTruthy();
  expect(screen.queryByText('Request Summary')).toBeNull();
});
