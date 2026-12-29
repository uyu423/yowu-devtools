import { EditorView } from '@codemirror/view';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import App from '@/App';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { buildShareHash } from '@/lib/shareUrl';
import { buildToolStateKey } from '@/lib/storageKeys';
import '@/test/loadTexts';
import '@/test/loadTools';

const payload = buildShareHash({
  v: 1,
  tool: 'curl-parser',
  state: { input: 'curl https://shared.test/' },
}).slice('#d='.length);

const editor = () =>
  EditorView.findFromDOM(document.querySelector<HTMLElement>('.cm-editor')!)!;
const text = () => editor().state.doc.toString();

async function switchLanguage(from: string, to: string) {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: new RegExp(`${from}$`) }));
  await user.click(screen.getByRole('option', { name: to }));
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

it('keeps a shared link across languages without showing it in the address', async () => {
  localStorage.setItem(
    buildToolStateKey('curl-parser'),
    JSON.stringify({ state: { input: 'curl https://saved.test/' }, updatedAt: 1 })
  );
  // What the inline script in index.html leaves behind
  window.history.replaceState({ usr: { sharedPayload: payload } }, '', '/curl/');
  render(
    <ThemeProvider>
      <BrowserRouter>
        <I18nProvider>
          <App />
        </I18nProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
  expect(text()).toBe('curl https://shared.test/');

  await switchLanguage('English', '한국어');
  expect(window.location.href).toBe(`${window.location.origin}/ko-KR/curl/`);
  expect(text()).toBe('curl https://shared.test/');

  const edited = 'curl https://edited.test/';
  act(() =>
    editor().dispatch({ changes: { from: 0, to: text().length, insert: edited } })
  );
  // The editor ignores new values from outside until typing has settled
  await screen.findByText('https://edited.test/', { selector: 'span' }, { timeout: 5000 });
  await switchLanguage('한국어', '日本語');
  expect(window.location.href).toBe(`${window.location.origin}/ja-JP/curl/`);
  // The summary follows the state of the tool after a short delay
  await new Promise((resolve) => setTimeout(resolve, 500));
  expect(text()).toBe(edited);
  expect(screen.getByText('https://edited.test/', { selector: 'span' })).toBeTruthy();
});
