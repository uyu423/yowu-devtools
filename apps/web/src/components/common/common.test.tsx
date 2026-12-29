import { StrictMode, useState } from 'react';
import { fireEvent, screen, within } from '@testing-library/react';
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
import { Notice } from './Notice';
import { PipelineStep } from './PipelineStep';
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

  it('explains the beta mark by hover, click and keyboard', async () => {
    const { user } = renderApp(<ToolHeader title="Video" description="" beta />);
    const help = screen.getByRole('button', { name: 'Help Beta' });
    const tip = () => screen.queryByText(/experimental and may be unstable/);
    expect(tip()).toBeNull();
    await user.hover(help);
    expect(tip()).not.toBeNull();
    await user.unhover(help);
    expect(tip()).toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(help);
    expect(tip()).not.toBeNull();
  });
});

describe('ErrorBanner', () => {
  it('shows the message with optional details', () => {
    renderApp(<ErrorBanner message="Invalid JSON" details="Line 3" />);
    expect(screen.getByRole('alert').textContent).toBe('Invalid JSONLine 3');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('opens technical details on request', async () => {
    const { user } = renderApp(
      <ErrorBanner message="Request failed" technicalDetails="ECONNRESET" />
    );
    const toggle = screen.getByRole('button', { name: 'Details' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('ECONNRESET')).toBeNull();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('ECONNRESET')).toBeTruthy();
    await user.click(toggle);
    expect(screen.queryByText('ECONNRESET')).toBeNull();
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

it('ActionBar shows its options before its actions', async () => {
  const onClick = vi.fn();
  const { user, container } = renderApp(
    <ActionBar actions={<button onClick={onClick}>Run</button>}>
      <span>Options</span>
    </ActionBar>
  );
  expect(container.textContent).toBe('OptionsRun');
  await user.click(screen.getByRole('button', { name: 'Run' }));
  expect(onClick).toHaveBeenCalledOnce();
});

describe('Notice', () => {
  it('shows its title and text, and is announced only on request', () => {
    renderApp(
      <>
        <Notice title="Careful">Tokens are secret</Notice>
        <Notice tone="info" role="status">
          Copied from the link
        </Notice>
      </>
    );
    expect(screen.getByText('Careful')).toBeTruthy();
    expect(screen.getByText('Tokens are secret')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Copied from the link');
  });
});

describe('PipelineStep', () => {
  const t = (key: string) => key;

  it('opens with the keyboard and switches the step separately', async () => {
    const onToggleOpen = vi.fn();
    const onToggleEnabled = vi.fn();
    const { user } = renderApp(
      <PipelineStep
        number={2}
        icon="svg"
        title="Crop"
        isEnabled={false}
        onToggleEnabled={onToggleEnabled}
        isOpen={false}
        onToggleOpen={onToggleOpen}
        t={t}
      >
        Settings
      </PipelineStep>
    );
    const step = within(screen.getByRole('group', { name: 'Crop' }));
    expect(step.getByRole('heading', { level: 3, name: /Crop/ })).toBeTruthy();
    expect(screen.queryByText('Settings')).toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(
      step.getByRole('button', { name: /Crop/, expanded: false })
    );
    await user.keyboard('{Enter}');
    expect(onToggleOpen).toHaveBeenCalledOnce();
    expect(onToggleEnabled).not.toHaveBeenCalled();
    await user.tab();
    await user.keyboard(' ');
    expect(onToggleEnabled).toHaveBeenCalledOnce();
    expect(step.getByRole('button', { name: 'common.enable' })).toBeTruthy();
  });

  it('has no switch if the step is always on', () => {
    renderApp(
      <PipelineStep
        number={5}
        icon="svg"
        title="Export"
        isEnabled
        isOpen
        onToggleOpen={vi.fn()}
        t={t}
      >
        Settings
      </PipelineStep>
    );
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByText('Settings')).toBeTruthy();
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
    await user.click(screen.getByText(label));
    expect(onRetry).not.toHaveBeenCalled();
    // It looked like a button before, but did nothing
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    // The explanation can be reached without a mouse
    await user.tab();
    expect(document.activeElement!.textContent).toBe(label);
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
  const trigger = (language: string, label = 'Select Language') =>
    screen.getByRole('button', { name: `${label} ${language}` });

  it('lists the languages and marks the current one', async () => {
    const { user } = renderApp(<LanguageSelector />, '/ko-KR/json/');
    expect(screen.queryByRole('listbox')).toBeNull();
    await user.click(trigger('한국어', '언어 선택'));
    expect(trigger('한국어', '언어 선택').getAttribute('aria-expanded')).toBe('true');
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
    expect(trigger('日本語', '言語を選択')).toBeTruthy();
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
  const visit = (hostname: string) =>
    vi.stubGlobal('location', { hostname, href: `https://${hostname}/json/` });
  const reserved = (container: HTMLElement) =>
    container.querySelector('.min-h-80')!;

  it('requests one ad per mount on the live site', () => {
    visit('tools.yowu.dev');
    const queue: object[] = [];
    requests(queue);
    function Tool() {
      const [text, setText] = useState('');
      return (
        <>
          <input value={text} onChange={(e) => setText(e.target.value)} />
          <GoogleAdsenseBlock />
        </>
      );
    }
    const { container, unmount } = renderApp(<Tool />, '/json/');
    expect(queue).toEqual([{}]);
    const ad = reserved(container).querySelector('ins.adsbygoogle')!;
    expect({ ...(ad as HTMLElement).dataset }).toEqual({
      adClient: 'ca-pub-2516647367332809',
      adSlot: '1679105600',
      adFormat: 'fluid',
      adLayoutKey: '-gp-e+1c-4d+81',
    });

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'a' } });
    expect(queue).toHaveLength(1);
    expect(container.querySelector('ins')).toBe(ad);

    unmount();
    renderApp(<Tool />, '/uuid/');
    expect(queue).toHaveLength(2);
  });

  it('requests an ad once in StrictMode and before the script has loaded', () => {
    visit('tools.yowu.dev');
    requests(undefined);
    renderApp(
      <StrictMode>
        <GoogleAdsenseBlock />
      </StrictMode>
    );
    expect(window.adsbygoogle).toEqual([{}]);
  });

  it.each(['localhost', 'preview.tools.yowu.dev'])(
    'shows a placeholder of the same size and requests nothing on %s',
    (hostname) => {
      const queue: object[] = [];
      requests(queue);
      visit('tools.yowu.dev');
      const live = renderApp(<GoogleAdsenseBlock />);
      const { className } = reserved(live.container);
      live.unmount();
      queue.length = 0;

      visit(hostname);
      const { container } = renderApp(<GoogleAdsenseBlock />);
      expect(queue).toEqual([]);
      expect(container.querySelector('ins, iframe, script')).toBeNull();
      expect(reserved(container).className).toBe(className);
      expect(screen.getByText('Advertisement').className).not.toContain('invisible');
    }
  );

  it.each([
    ['/json/', 'Advertisement'],
    ['/ko-KR/json/', '광고'],
    ['/ja-JP/json/', '広告'],
    ['/zh-CN/json/', '广告'],
    ['/es-ES/json/', 'Anuncio'],
  ])('labels the ad above it on %s', (address, label) => {
    renderApp(<GoogleAdsenseBlock />, address);
    const text = screen.getByText(label);
    expect(text.nextElementSibling!.contains(document.querySelector('.min-h-80'))).toBe(true);
  });

  it('shows label and frame only with an ad and keeps the space', () => {
    visit('tools.yowu.dev');
    requests([]);
    const { container } = renderApp(<GoogleAdsenseBlock />);
    const label = screen.getByText('Advertisement');
    expect(label.classList).toContain('invisible');
    expect(label.classList).toContain(
      'group-has-[[data-ad-status=filled]]/ad:visible'
    );
    expect(reserved(container).parentElement!.classList).toContain(
      'border-transparent'
    );
  });

  it('keeps the page working when the request fails', () => {
    visit('tools.yowu.dev');
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    requests({
      push: () => {
        throw new Error('blocked');
      },
    });
    const { container } = renderApp(<GoogleAdsenseBlock />);
    expect(error).toHaveBeenCalledWith('AdSense error:', expect.any(Error));
    expect(reserved(container)).not.toBeNull();
  });
});
