import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RequestSpec } from '@yowu-devtools/shared';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { useExtension } from './useExtension';

const CACHE_KEY = STORAGE_KEYS.share.extensionGrantedOrigins;
const ORIGIN = 'https://api.test';

type Message = { type: string; payload?: unknown };

/** Installs a fake extension; `reply` returns the answer to each message. */
function installExtension(reply: (message: Message) => unknown) {
  const runtime = {
    lastError: undefined as { message: string } | undefined,
    sendMessage: vi.fn(
      (_id: string, message: Message, callback: (r: unknown) => void) =>
        callback(reply(message))
    ),
  };
  vi.stubGlobal('chrome', { runtime });
  return runtime;
}

const setup = (options: Parameters<typeof useExtension>[0] = { autoCheck: false }) =>
  renderHook(() => useExtension(options)).result;

const spec: RequestSpec = {
  id: 'r1',
  method: 'GET',
  url: `${ORIGIN}/x`,
  headers: [],
  body: { kind: 'none' },
  options: { timeoutMs: 1000, redirect: 'follow', credentials: 'omit' },
};

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('connection check', () => {
  it('connects on mount when the extension answers', async () => {
    const runtime = installExtension(() => ({ type: 'PONG', version: '1.0.0' }));
    const result = setup({ extensionId: 'my-extension' });
    expect(result.current.status).toBe('checking');
    expect(result.current.isAvailable).toBe(false);

    await waitFor(() => expect(result.current.status).toBe('connected'));
    expect(result.current.isAvailable).toBe(true);
    expect(result.current.error).toBeNull();
    expect(runtime.sendMessage).toHaveBeenCalledWith(
      'my-extension',
      { type: 'PING', version: '1.0.0' },
      expect.any(Function)
    );
  });

  it('does not contact the extension on mount when told not to', () => {
    const runtime = installExtension(() => ({ type: 'PONG' }));
    setup({ autoCheck: false });
    expect(runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('reports a browser without extension support', async () => {
    const result = setup();
    await act(async () => {
      expect(await result.current.checkConnection()).toBe(false);
    });
    expect(result.current.status).toBe('not-installed');
    expect(result.current.error).toBe('Chrome runtime not available');
  });

  it('reports the browser error when the extension is missing', async () => {
    const runtime = installExtension(() => undefined);
    runtime.lastError = { message: 'Receiving end does not exist.' };
    const result = setup();
    await act(() => result.current.checkConnection());
    expect(result.current.error).toBe('Receiving end does not exist.');
  });

  it('reports an empty answer', async () => {
    installExtension(() => undefined);
    const result = setup();
    await act(() => result.current.checkConnection());
    expect(result.current.status).toBe('not-installed');
    expect(result.current.error).toBe('No response from extension');
  });

  it('does not accept an unrelated answer as connected', async () => {
    installExtension(() => ({ type: 'GRANTED_ORIGINS', payload: { origins: [] } }));
    const result = setup();
    await act(async () => {
      expect(await result.current.checkConnection()).toBe(false);
    });
    expect(result.current.status).toBe('not-installed');
  });

  it.each([
    [new Error('Invalid extension id'), 'Invalid extension id'],
    ['odd failure', 'Failed to connect to extension'],
  ])('survives a throwing browser API (%s)', async (thrown, message) => {
    installExtension(() => {
      throw thrown;
    });
    const result = setup();
    await act(() => result.current.checkConnection());
    expect(result.current.error).toBe(message);
  });

  it('gives up after three seconds of silence and can be retried', async () => {
    vi.useFakeTimers();
    const runtime = installExtension(() => ({ type: 'PONG' }));
    runtime.sendMessage.mockImplementationOnce(() => {});
    const result = setup();
    let first!: Promise<boolean>;
    act(() => {
      first = result.current.checkConnection();
    });
    await act(() => vi.advanceTimersByTimeAsync(2999));
    expect(result.current.status).toBe('checking');

    // A second check while one is running does not send another message
    await act(async () => {
      expect(await result.current.checkConnection()).toBe(false);
    });
    expect(runtime.sendMessage).toHaveBeenCalledTimes(1);

    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(await first).toBe(false);
    expect(result.current.error).toBe('Extension did not respond in time');

    await act(async () => {
      expect(await result.current.checkConnection()).toBe(true);
    });
    expect(result.current.status).toBe('connected');
    expect(result.current.error).toBeNull();
  });
});

describe('without an extension id', () => {
  it('never contacts the browser and explains the missing setting', async () => {
    const runtime = installExtension(() => ({ type: 'PONG' }));
    const result = setup({ extensionId: '' });
    expect(result.current.status).toBe('not-installed');
    await act(async () => {
      expect(await result.current.checkConnection()).toBe(false);
      expect(await result.current.checkPermission(ORIGIN)).toBe(false);
      expect(await result.current.requestPermission(ORIGIN)).toBe(false);
      expect(await result.current.getGrantedOrigins()).toEqual([]);
      await expect(result.current.executeRequest(spec)).rejects.toThrow(
        'Extension ID not configured'
      );
    });
    expect(result.current.error).toMatch(/VITE_EXTENSION_ID/);
    expect(runtime.sendMessage).not.toHaveBeenCalled();
  });
});

describe('executeRequest', () => {
  it('sends the request and returns the response of the extension', async () => {
    const payload = { id: 'r1', ok: true, status: 200 };
    const runtime = installExtension(() => ({ type: 'RESPONSE', payload }));
    await expect(setup().current.executeRequest(spec)).resolves.toEqual(payload);
    expect(runtime.sendMessage.mock.calls[0][1]).toEqual({
      type: 'EXECUTE_REQUEST',
      version: '1.0.0',
      payload: spec,
    });
  });

  it('rejects with the code and details of an extension error', async () => {
    installExtension(() => ({
      type: 'ERROR',
      error: { code: 'INVALID_URL', message: 'Bad URL' },
    }));
    await expect(setup().current.executeRequest(spec)).rejects.toMatchObject({
      message: 'Bad URL',
      code: 'INVALID_URL',
      details: 'Error Code: INVALID_URL\nMessage: Bad URL',
    });
  });

  it('rejects an unrelated answer', async () => {
    installExtension(() => ({ type: 'PONG' }));
    await expect(setup().current.executeRequest(spec)).rejects.toThrow(
      'Unexpected response type'
    );
  });
});

describe('permissions', () => {
  it.each(['checkPermission', 'requestPermission'] as const)(
    '%s remembers a granted origin',
    async (method) => {
      const runtime = installExtension(() => ({
        type: 'PERMISSION_STATUS',
        payload: { granted: true, origin: ORIGIN },
      }));
      const result = setup();
      await act(async () => {
        expect(await result.current[method](ORIGIN)).toBe(true);
      });
      expect(JSON.parse(localStorage.getItem(CACHE_KEY)!)).toEqual([ORIGIN]);
      expect(runtime.sendMessage.mock.calls[0][1]).toEqual({
        type:
          method === 'checkPermission' ? 'CHECK_PERMISSION' : 'REQUEST_PERMISSION',
        version: '1.0.0',
        payload: { origin: ORIGIN },
      });

      // The next check is answered from the cache
      expect(await result.current.checkPermission(ORIGIN)).toBe(true);
      expect(runtime.sendMessage).toHaveBeenCalledTimes(1);
    }
  );

  it.each(['checkPermission', 'requestPermission'] as const)(
    '%s does not remember a refused origin',
    async (method) => {
      installExtension(() => ({
        type: 'PERMISSION_STATUS',
        payload: { granted: false, origin: ORIGIN },
      }));
      expect(await setup().current[method](ORIGIN)).toBe(false);
      expect(localStorage.getItem(CACHE_KEY)).toBeNull();
    }
  );

  it.each(['checkPermission', 'requestPermission'] as const)(
    '%s treats an unrelated answer as refused',
    async (method) => {
      installExtension(() => ({ type: 'PONG' }));
      expect(await setup().current[method](ORIGIN)).toBe(false);
    }
  );

  it('treats a failed permission check as refused', async () => {
    installExtension(() => undefined);
    expect(await setup().current.checkPermission(ORIGIN)).toBe(false);
  });

  it.each([
    [
      () => ({ type: 'ERROR', error: { code: 'X', message: 'Popup closed' } }),
      'Popup closed',
    ],
    [() => undefined, 'No response from extension'],
    [
      () => {
        throw 'odd failure';
      },
      'Permission request failed',
    ],
  ])('exposes why a permission request failed (case %#)', async (reply, message) => {
    installExtension(reply);
    const result = setup();
    await act(async () => {
      expect(await result.current.requestPermission(ORIGIN)).toBe(false);
    });
    expect(result.current.error).toBe(message);
  });

  it('asks the extension when the cached list is broken', async () => {
    localStorage.setItem(CACHE_KEY, '{');
    const runtime = installExtension(() => ({
      type: 'PERMISSION_STATUS',
      payload: { granted: true, origin: ORIGIN },
    }));
    expect(await setup().current.checkPermission(ORIGIN)).toBe(true);
    expect(runtime.sendMessage).toHaveBeenCalledTimes(1);
  });

  it('still grants access when the origin cannot be cached', async () => {
    installExtension(() => ({
      type: 'PERMISSION_STATUS',
      payload: { granted: true, origin: ORIGIN },
    }));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(await setup().current.checkPermission(ORIGIN)).toBe(true);
  });
});

describe('getGrantedOrigins', () => {
  it('returns the origins known to the extension', async () => {
    installExtension(() => ({
      type: 'GRANTED_ORIGINS',
      payload: { origins: [ORIGIN] },
    }));
    expect(await setup().current.getGrantedOrigins()).toEqual([ORIGIN]);
  });

  it.each([() => ({ type: 'PONG' }), () => undefined])(
    'returns an empty list without a usable answer (case %#)',
    async (reply) => {
      installExtension(reply);
      expect(await setup().current.getGrantedOrigins()).toEqual([]);
    }
  );
});
