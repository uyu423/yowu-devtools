import { screen } from '@testing-library/react';
import { Toaster, toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { ActionBar } from './ActionBar';
import { ErrorBanner } from './ErrorBanner';
import { ExtensionStatus } from './ExtensionStatus';
import { FileDownload } from './FileDownload';
import { GoogleAdsenseBlock } from './GoogleAdsenseBlock';
import { LanguageSelector } from './LanguageSelector';
import { ModeToggle } from './ModeToggle';
import { ResultPanel } from './ResultPanel';
import { ToolHeader } from './ToolHeader';

// jsdom does not implement Blob.text()
Blob.prototype.text ??= function (this: Blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(this);
  });
};

// Sonner replays visible toasts to the next test's Toaster
afterEach(() => void toast.dismiss());

describe('ToolHeader', () => {
  it('shows only the actions that are available', () => {
    renderApp(<ToolHeader title="Hash" description="Hashes text" />);
    expect(screen.getByRole('heading', { name: 'Hash' })).toBeTruthy();
    expect(screen.getByText('Hashes text')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('runs share and reset', async () => {
    const onShare = vi.fn();
    const onReset = vi.fn();
    const { user } = renderApp(
      <ToolHeader title="Hash" description="" onShare={onShare} onReset={onReset} />
    );
    await user.click(screen.getByRole('button', { name: 'Share State' }));
    expect(onShare).toHaveBeenCalledOnce();
    expect(onReset).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Reset Tool' }));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it('explains the beta mark on hover', async () => {
    const { user } = renderApp(<ToolHeader title="Video" description="" beta />);
    expect(screen.queryByText(/experimental/)).toBeNull();
    await user.hover(screen.getByText('Beta'));
    expect(screen.getByText(/experimental and may be unstable/)).toBeTruthy();
  });
});

describe('ErrorBanner', () => {
  it('shows the message with optional details', () => {
    const { container } = renderApp(
      <ErrorBanner message="Invalid JSON" details="Line 3" />
    );
    expect(container.textContent).toBe('Invalid JSONLine 3');
  });

  it('leaves out missing details and stays hidden without a message', () => {
    const { container } = renderApp(
      <>
        <ErrorBanner message="Only message" />
        <ErrorBanner message="" details="orphan" />
      </>
    );
    expect(container.textContent).toBe('Only message');
  });
});

it('ActionBar shows its actions', async () => {
  const onClick = vi.fn();
  const { user } = renderApp(
    <ActionBar>
      <button onClick={onClick}>Run</button>
    </ActionBar>
  );
  await user.click(screen.getByRole('button', { name: 'Run' }));
  expect(onClick).toHaveBeenCalledOnce();
});

describe('ModeToggle', () => {
  it('reports the chosen mode', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(
      <ModeToggle
        options={[
          { value: 'encode', label: 'Encode', icon: <svg role="img" aria-label="lock" /> },
          { value: 'decode', label: 'Decode' },
        ]}
        value="encode"
        onChange={onChange}
        size="sm"
        variant="pill"
      />
    );
    expect(screen.getByRole('img', { name: 'lock' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Encode/, pressed: true })
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Decode', pressed: false })
    ).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Decode' }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith('decode');
  });
});

describe('ExtensionStatus', () => {
  it.each([
    ['checking', 'Checking...'],
    ['permission-required', 'Permission Required'],
    ['connected', 'CORS Bypass Ready'],
  ] as const)('shows "%s" without offering a retry', async (status, label) => {
    const onRetry = vi.fn();
    const { user } = renderApp(
      <ExtensionStatus status={status} onRetry={onRetry} />
    );
    await user.click(screen.getByRole('button', { name: label }));
    expect(onRetry).not.toHaveBeenCalled();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('offers retry and installation when the extension is missing', async () => {
    const onRetry = vi.fn();
    const { user } = renderApp(
      <ExtensionStatus status="not-installed" onRetry={onRetry} />
    );
    const button = screen.getByRole('button', { name: 'Not Connected' });
    await user.click(button);
    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.getByText(/Extension not detected/)).toBeTruthy();
    expect(
      screen
        .getByRole<HTMLAnchorElement>('link', { name: 'Install Extension' })
        .href
    ).toContain('https://chromewebstore.google.com/');
  });
});

describe('FileDownload', () => {
  function stubDownloads() {
    const blobs: Blob[] = [];
    const revoke = vi.fn();
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, {
        createObjectURL: (blob: Blob) => {
          blobs.push(blob);
          return 'blob:test';
        },
        revokeObjectURL: revoke,
      })
    );
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      names.push(`${this.href} ${this.download}`);
    });
    return { blobs, names, revoke };
  }

  it('saves the content under the given name and type', async () => {
    const { blobs, names, revoke } = stubDownloads();
    const { user } = renderApp(
      <>
        <Toaster />
        <FileDownload content="{}" fileName="data.json" mimeType="application/json">
          Save JSON
        </FileDownload>
      </>
    );
    await user.click(screen.getByRole('button', { name: 'Save JSON' }));
    expect(names).toEqual(['blob:test data.json']);
    expect(await blobs[0].text()).toBe('{}');
    expect(blobs[0].type).toBe('application/json');
    expect(revoke).toHaveBeenCalledWith('blob:test');
    expect(document.querySelector('a[download]')).toBeNull();
    expect(
      await screen.findByText('File downloaded successfully')
    ).toBeTruthy();
  });

  it('uses a default name and label', async () => {
    const { blobs, names } = stubDownloads();
    const { user } = renderApp(<FileDownload content="x" />);
    await user.click(screen.getByRole('button', { name: 'Download' }));
    expect(names).toEqual(['blob:test download.txt']);
    expect(blobs[0].type).toBe('text/plain');
  });

  it('reports a failed download', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    stubDownloads();
    URL.createObjectURL = () => {
      throw new Error('no memory');
    };
    const { user } = renderApp(
      <>
        <Toaster />
        <FileDownload content="x" />
      </>
    );
    await user.click(screen.getByRole('button', { name: 'Download' }));
    expect(await screen.findByText('Failed to download file')).toBeTruthy();
  });

  it('is disabled without content or on request', () => {
    renderApp(
      <>
        <FileDownload content="">Empty</FileDownload>
        <FileDownload content="x" disabled>
          Blocked
        </FileDownload>
      </>
    );
    for (const name of ['Empty', 'Blocked']) {
      expect(
        screen.getByRole<HTMLButtonElement>('button', { name }).disabled
      ).toBe(true);
    }
  });
});

describe('ResultPanel', () => {
  it('names the copy button without a tooltip text', () => {
    renderApp(<ResultPanel title="Result" value="a" copyMessage="Done" />);
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
  });

  const copyButton = () =>
    screen.getByRole<HTMLButtonElement>('button', { name: 'Copy result' });
  const panel = (value: string, disabled = false) => (
    <>
      <Toaster />
      <ResultPanel
        title="Result"
        value={value}
        copyMessage="Result copied"
        copyTooltip="Copy result"
        placeholder="Nothing yet"
        disabled={disabled}
      />
    </>
  );

  it('shows the result read-only and copies it', async () => {
    const { user } = renderApp(panel('abc123'));
    const editor = screen.getByRole('textbox');
    expect(editor.textContent).toBe('abc123');
    expect(editor.getAttribute('contenteditable')).toBe('false');

    await user.click(copyButton());
    expect(await navigator.clipboard.readText()).toBe('abc123');
    expect(await screen.findByText('Result copied')).toBeTruthy();
  });

  it('cannot copy an empty or invalid result', () => {
    const view = renderApp(panel(''));
    expect(screen.getByText('Nothing yet')).toBeTruthy();
    expect(copyButton().disabled).toBe(true);
    view.unmount();
    renderApp(panel('stale', true));
    expect(copyButton().disabled).toBe(true);
  });

  it('offers a file and shows progress only if the tool asks for it', () => {
    const view = renderApp(panel('a'));
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    view.unmount();

    const downloadable = (isProcessing: boolean) => (
      <ResultPanel
        title="Result"
        value="a"
        copyMessage="Done"
        disabled={isProcessing}
        download={{ fileName: 'a.txt' }}
        isProcessing={isProcessing}
      />
    );
    const download = () =>
      screen.getByRole<HTMLButtonElement>('button', { name: 'Download' });
    const busy = renderApp(downloadable(true));
    expect(screen.getByRole('status').textContent).toBe('Processing...');
    expect(download().disabled).toBe(true);
    busy.unmount();
    renderApp(downloadable(false));
    expect(screen.getByRole('status').textContent).toBe('');
    expect(download().disabled).toBe(false);
  });
});

describe('LanguageSelector', () => {
  const trigger = (name: string) => screen.getByRole('button', { name });

  it('lists the languages and marks the current one', async () => {
    const { user } = renderApp(<LanguageSelector />, '/ko-KR/json/');
    expect(screen.queryByRole('listbox')).toBeNull();
    await user.click(trigger('한국어'));
    expect(trigger('한국어').getAttribute('aria-expanded')).toBe('true');
    expect(
      screen.getAllByRole('option').map((option) => option.textContent)
    ).toEqual(['English', '한국어', '日本語', '中文', 'Español']);
    expect(
      screen.getByRole('option', { selected: true }).textContent
    ).toBe('한국어');
  });

  it('switches the language and stays on the same tool', async () => {
    const { user, location } = renderApp(<LanguageSelector />, '/json/');
    await user.click(trigger('English'));
    await user.click(screen.getByRole('option', { name: '日本語' }));
    expect(location().pathname).toBe('/ja-JP/json/');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger('日本語')).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEYS.common.locale)).toBe('ja-JP');
  });

  it('closes with Escape or a click outside without changing anything', async () => {
    const { user, location } = renderApp(
      <>
        <LanguageSelector />
        <p>Outside</p>
      </>,
      '/json/'
    );
    await user.click(trigger('English'));
    await user.keyboard('a');
    expect(screen.queryByRole('listbox')).not.toBeNull();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();

    await user.click(trigger('English'));
    await user.click(screen.getByText('Outside'));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(location().pathname).toBe('/json/');
  });
});

describe('GoogleAdsenseBlock', () => {
  const requests = (queue: unknown) => vi.stubGlobal('adsbygoogle', queue);

  it('requests one ad per block and shows the disclaimer', () => {
    const queue: object[] = [];
    requests(queue);
    const { container } = renderApp(<GoogleAdsenseBlock />, '/json/');
    expect(queue).toEqual([{}]);
    expect(container.querySelector('p')?.textContent).toMatch(/ad/i);
  });

  it('keeps the page working when ads are blocked or fail', () => {
    const { unmount } = renderApp(<GoogleAdsenseBlock />);
    unmount();

    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(STORAGE_KEYS.common.theme, 'dark');
    requests({
      push: () => {
        throw new Error('blocked');
      },
    });
    const { container } = renderApp(<GoogleAdsenseBlock />);
    expect(error).toHaveBeenCalledWith('AdSense error:', expect.any(Error));
    expect(container.querySelector('p')?.textContent).toMatch(/ad/i);
  });
});
