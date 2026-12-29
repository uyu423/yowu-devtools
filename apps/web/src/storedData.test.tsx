import { render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ResizablePanels } from '@/components/common/ResizablePanels';
import { useExtension } from '@/hooks/useExtension';
import { useFavorites } from '@/hooks/useFavorites';
import { useRecentTools } from '@/hooks/useRecentTools';
import { useToolOrder } from '@/hooks/useToolOrder';
import { createChunkLoader } from '@/lib/chunkLoader';
import { getStoredApiTesterState } from '@/lib/curl/convertToApiTester';
import { detectLocale } from '@/lib/i18nUtils';
import { createInstallController } from '@/lib/pwa/installController';
import { renderApp } from '@/test/renderApp';
import { WarningBanner } from '@/tools/api-burst-test/components/WarningBanner';
import { ResultBanner } from '@/tools/api-diff/components/ResultBanner';
import { useDomainPresets } from '@/tools/api-diff/hooks/useDomainPresets';
import { useHistory } from '@/tools/api-diff/hooks/useHistory';
import { useApiHistory } from '@/tools/api-tester/hooks/useApiHistory';
import { useCorsAllowlist } from '@/tools/api-tester/hooks/useCorsAllowlist';
import { hashTool } from '@/tools/hash';
import { usePipelinePresets as useImagePresets } from '@/tools/image-studio/hooks/usePipelinePresets';
import { usePipelinePresets as useVideoPresets } from '@/tools/video-studio/hooks/usePipelinePresets';

/**
 * Data as v1.16.1 has stored it in the browsers of users. Keys and values are
 * written out on purpose: if a test fails, users would lose this data. Convert
 * the old format instead of changing the example.
 */
let stored: [string, string][];
const store = (key: string, value: unknown) => {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  localStorage.setItem(`yowu-devtools:${key}`, text);
  stored.push([`yowu-devtools:${key}`, text]);
};
const hook = <T,>(use: () => T) => renderHook(use).result.current;

beforeEach(() => {
  stored = [];
  vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => {
  // Reading has changed nothing
  for (const [key, text] of stored) expect(localStorage.getItem(key)).toBe(text);
});

describe('settings', () => {
  it('language', () => {
    store('common:locale', 'ja-JP');
    expect(detectLocale('/json/')).toBe('ja-JP');
  });

  it('theme', () => {
    store('common:theme', 'dark');
    renderApp(<p />);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('collapsed sidebar', async () => {
    store('common:sidebar-collapsed', 'true');
    vi.resetModules();
    const { useSidebarCollapse } = await import('@/hooks/useSidebarCollapse');
    expect(hook(useSidebarCollapse).isCollapsed).toBe(true);
  });

  it('order, favorites and recent tools', () => {
    store('common:tool-sort', 'newest');
    store('common:favorites', ['json', 'cron']);
    store('common:recent-tools', [{ toolId: 'yaml', timestamp: 1767225600000 }]);
    expect(hook(useToolOrder)[0]).toBe('newest');
    expect(hook(useFavorites).favorites).toEqual(['json', 'cron']);
    expect(hook(useRecentTools).recentTools).toEqual([
      { toolId: 'yaml', timestamp: 1767225600000 },
    ]);
  });

  it('dismissed offer to install the app', () => {
    store('common:pwa:install-dismissed-until', '4102444800000'); // 2100
    expect(createInstallController().getState().dismissed).toBe(true);
  });

  it('servers the extension may use', async () => {
    store('share:extension:granted-origins', ['https://api.test']);
    const extension = hook(() => useExtension({ autoCheck: false }));
    // Without this entry it would ask the extension, which is not there
    expect(await extension.checkPermission('https://api.test')).toBe(true);
  });
});

describe('API Tester', () => {
  it('history and favorites', () => {
    const item = {
      id: 'abc',
      timestamp: 1767225600000,
      name: 'List users',
      request: {
        method: 'POST',
        url: 'https://api.test/users?page=2',
        headers: [{ id: 'h', key: 'Accept', value: '*/*', enabled: true }],
        body: { kind: 'text', text: 'hi' },
      },
      response: { status: 201, statusText: 'Created', timingMs: 12 },
    };
    store('api-tester:history', [item]);
    store('api-tester:favorites', ['abc']);
    const { history, isFavorite } = hook(useApiHistory);
    expect(history).toEqual([item]);
    expect(isFavorite('abc')).toBe(true);
  });

  it('servers that need the extension', () => {
    store('api-tester:cors-allowlist', ['https://api.test']);
    expect([...hook(useCorsAllowlist).allowedOrigins]).toEqual([
      'https://api.test',
    ]);
  });
});

describe('API Diff', () => {
  it('history', () => {
    const item = {
      id: '1767225600000-a',
      ts: 1767225600000,
      name: 'PUT /users',
      share:
        'N4IgtgpgLgFg9gExALhABQKoBUQBoQAOAhrCiAPQCuAzhAE7V6FF1FiPIDaAuvjBEQT0OPfACNEATzLAAvkwRwwRAJYA7AIJkYUKAWrJy5IgDohANwVLVagELbd+w+TFmIl2UA',
    };
    store('api-diff:history', { version: 2, items: [item] });
    const { items, loadItem } = hook(useHistory);
    expect(items).toEqual([item]);
    expect(loadItem(items[0])).toMatchObject({
      method: 'PUT',
      path: '/users',
      body: '{}',
      domainA: 'https://a.dev',
      domainB: 'https://b.dev',
    });
  });

  it('domain presets', () => {
    const presets = [{ id: 'p', title: 'Prod', domain: 'https://api.test' }];
    store('api-diff:domain-presets', { version: 1, presets });
    expect(hook(useDomainPresets).presets).toEqual(presets);
  });
});

it('notes of API Burst Test', () => {
  store('api-burst-test:warning-responsible-dismissed', 'true');
  store('api-burst-test:warning-limitations-dismissed', 'false');
  renderApp(<WarningBanner />);
  // Only an open note has a heading
  expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([
    'Browser-Based Limitations',
  ]);
});

it('presets of Image Studio', () => {
  const preset = {
    id: 'i',
    name: 'Blog',
    description: 'Wide',
    createdAt: 1767225600000,
    settings: {
      cropEnabled: true,
      cropX: 10,
      cropY: 0,
      cropWidth: 400,
      cropHeight: 200,
      resizeEnabled: true,
      resizeWidth: 640,
      resizeHeight: 320,
      exportFormat: 'webp',
      quality: 80,
      exportSuffix: '-web',
    },
  };
  store('image-studio:pipeline-presets', { version: 1, presets: [preset] });
  expect(hook(useImagePresets).presets).toMatchObject([preset]);
});

it('presets of Video Studio', () => {
  const preset = {
    id: 'v',
    name: 'Social',
    createdAt: 1767225600000,
    settings: {
      trimEnabled: true,
      cutEnabled: false,
      cropEnabled: false,
      resizeEnabled: true,
      resizeWidth: 1280,
      resizeHeight: 720,
      resizeLockAspect: true,
      resizeMode: 'contain',
      exportFormat: 'webm',
      qualityPreset: 'high',
      exportSuffix: '_hd',
    },
  };
  store('video-studio:pipeline-presets', { version: 1, presets: [preset] });
  expect(hook(useVideoPresets).presets).toEqual([preset]);
});

it('state of a tool', () => {
  store('hash:state', {
    state: { mode: 'hash', text: 'stored text', algorithm: 'SHA-512' },
    updatedAt: 1767225600000,
  });
  renderApp(<hashTool.Component />, '/hash/');
  expect(document.querySelector('.cm-content')!.textContent).toBe('stored text');
});

it('key of a tool that the user wants to keep, since v1.18.0', () => {
  store('hash:remember-key', 'true');
  store('hash:state', {
    state: { mode: 'hmac', text: 'abc', hmacKeyText: 'stored key' },
    updatedAt: 1767225600000,
  });
  renderApp(<hashTool.Component />, '/hash/');
  expect(screen.getByLabelText<HTMLInputElement>('HMAC Key').value).toBe(
    'stored key'
  );
});

describe('sizes of panels', () => {
  it('height of an editor', () => {
    store('base64:ui:input-height', '432');
    const { container } = renderApp(
      <EditorPanel
        title="Input"
        value=""
        onChange={() => {}}
        resizable
        heightStorageKey="base64:ui:input-height"
      />
    );
    expect(container.querySelector('[style*="432px"]')).not.toBeNull();
  });

  it('height of the differences in API Diff', () => {
    store('api-diff:ui:diff-table-height', '345');
    const { container } = renderApp(
      <ResultBanner
        hasResponses
        comparison={{
          isSame: false,
          statusSame: true,
          bodySame: false,
          statusA: 200,
          statusB: 200,
          differentFields: [{ path: 'a', valueA: 1, valueB: 2 }],
        }}
      />
    );
    expect(container.querySelector('[style*="345px"]')).not.toBeNull();
  });

  it.each(['json:ui:panel-width', 'api-tester:ui:request-response-split'])(
    'share of the left side: %s',
    (key) => {
      store(key, '61.5');
      const { container } = render(
        <ResizablePanels storageKey={key} leftPanel="left" rightPanel="right" />
      );
      expect(container.innerHTML).toContain('61.5%');
    }
  );
});

describe('of one tab', () => {
  it('request from the cURL Parser', () => {
    sessionStorage.setItem(
      'yowu-devtools:api-tester:session:from-curl',
      '{"method":"PUT","url":"https://api.test/"}'
    );
    expect(getStoredApiTesterState()).toEqual({
      method: 'PUT',
      url: 'https://api.test/',
    });
  });

  it('note about a reload', async () => {
    sessionStorage.setItem('yowu-devtools:common:chunk-reload', 'tool:json');
    const loader = createChunkLoader('tool', async () => 'code');
    expect(await loader.recover('yaml', () => true)).toBe(false);
    await loader.load('json');
    expect(sessionStorage.getItem('yowu-devtools:common:chunk-reload')).toBeNull();
  });
});
