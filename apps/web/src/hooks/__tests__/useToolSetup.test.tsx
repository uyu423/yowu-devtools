import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { koKR } from '@/i18n';
import { useToolSetup } from '../useToolSetup';

const DEFAULTS = { input: 'a', open: true };
const writeText = vi.fn().mockResolvedValue(undefined);
const share = vi.fn().mockResolvedValue(undefined);

const wrapper = ({ children }: { children: ReactNode }) => (
  <MemoryRouter initialEntries={['/ko-KR/json/']}>
    <I18nProvider>{children}</I18nProvider>
  </MemoryRouter>
);
const setup = (options?: Parameters<typeof useToolSetup<typeof DEFAULTS>>[3]) =>
  renderHook(() => useToolSetup('json', 'json', DEFAULTS, options), { wrapper });

beforeEach(() => {
  writeText.mockClear();
  share.mockClear();
  vi.spyOn(toast, 'success').mockReturnValue(1);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  Object.defineProperty(navigator, 'share', { configurable: true, value: share });
});
afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard');
  Reflect.deleteProperty(navigator, 'share');
});

describe('useToolSetup', () => {
  it('sets the translated page title and restores it on unmount', () => {
    document.title = 'before';
    const { unmount } = setup();
    expect(document.title).toBe(`${koKR.tool.json.title} | Yowu's DevTools`);
    unmount();
    expect(document.title).toBe('before');
  });

  it('describes what will be shared, following state changes', () => {
    const { result } = setup({
      isSensitive: true,
      shareStateFilter: ({ input }) => ({ input }),
    });
    expect(result.current.shareModalProps).toMatchObject({
      isOpen: false,
      toolName: koKR.tool.json.title,
      isSensitive: true,
      includedFields: ['input'],
      excludedFields: ['open'],
      isUrlTooLong: false,
    });
    act(() => result.current.updateState({ input: 'something longer' }));
    expect(result.current.shareModalProps.urlLength).toBe(
      result.current.generateShareUrl().length
    );
  });

  it('opens and closes the share dialog without sharing', () => {
    const { result } = setup();
    act(() => result.current.handleShare());
    expect(result.current.shareModalProps.isOpen).toBe(true);
    act(() => result.current.shareModalProps.onClose());
    expect(result.current.shareModalProps.isOpen).toBe(false);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies the link on desktop after confirmation', async () => {
    const { result } = setup();
    act(() => result.current.handleShare());
    await act(() => result.current.shareModalProps.onConfirm());
    expect(result.current.isMobile).toBe(false);
    expect(result.current.shareModalProps.isOpen).toBe(false);
    expect(writeText).toHaveBeenCalledExactlyOnceWith(
      result.current.generateShareUrl()
    );
    expect(share).not.toHaveBeenCalled();
  });

  it('uses the share sheet on mobile after confirmation', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('iPhone');
    const { result } = setup();
    await act(() => result.current.shareModalProps.onConfirm());
    expect(result.current.isMobile).toBe(true);
    expect(share).toHaveBeenCalledOnce();
    expect(writeText).not.toHaveBeenCalled();
  });
});
