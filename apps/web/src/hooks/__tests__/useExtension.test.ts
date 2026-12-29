import { act, renderHook, waitFor } from '@testing-library/react';
import type {
  ExtensionResponse,
  RequestSpec,
  WebAppMessage,
} from '@yowu-devtools/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { useExtension } from '../useExtension';

const ORIGIN = 'https://api.test';
const CACHE = STORAGE_KEYS.share.extensionGrantedOrigins;
const SPEC: RequestSpec = {
  id: '1',
  method: 'GET',
  url: `${ORIGIN}/x`,
  headers: [],
  body: { kind: 'none' },
  options: { timeoutMs: 1000, redirect: 'follow', credentials: 'omit' },
};
const status = (granted: boolean): ExtensionResponse => ({
  type: 'PERMISSION_STATUS',
  payload: { granted, origin: ORIGIN },
});
const failure: ExtensionResponse = {
  type: 'ERROR',
  error: { code: 'NETWORK_ERROR', message: 'unreachable' },
};
const PONG: ExtensionResponse = { type: 'PONG', version: '1.0.0' };

type Send = (
  id: string,
  message: WebAppMessage,
  callback: (response?: unknown) => void
) => void;
const send = vi.fn<Send>();
const runtime: { sendMessage: Send; lastError?: { message: string } } = {
  sendMessage: send,
};
const answer = (response?: unknown) =>
  send.mockImplementation((_id, _message, callback) => callback(response));

const setup = (options: Parameters<typeof useExtension>[0] = {}) =>
  renderHook(() =>
    useExtension({ extensionId: 'ext', autoCheck: false, ...options })
  ).result;

beforeEach(() => {
  send.mockReset();
  delete runtime.lastError;
  vi.stubGlobal('chrome', { runtime });
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('connection', () => {
  it('pings the extension on mount', async () => {
    answer(PONG);
    const result = setup({ autoCheck: true });
    expect(result.current.isAvailable).toBe(false);
    await waitFor(() => expect(result.current.status).toBe('connected'));
    expect(result.current).toMatchObject({ isAvailable: true, error: null });
    expect(send).toHaveBeenCalledExactlyOnceWith(
      'ext',
      expect.objectContaining({ type: 'PING' }),
      expect.any(Function)
    );
  });

  it('pings only once in Strict Mode', async () => {
    send.mockImplementation((_id, _message, callback) => void setTimeout(() => callback(PONG)));
    const { result } = renderHook(() => useExtension({ extensionId: 'ext' }), {
      reactStrictMode: true,
    });
    expect(result.current.status).toBe('checking');
    await waitFor(() => expect(result.current.status).toBe('connected'));
    expect(send).toHaveBeenCalledOnce();
  });

  it('waits for an explicit check when automatic checks are off', () => {
    expect(setup().current.status).toBe('checking');
    expect(send).not.toHaveBeenCalled();
  });

  it('uses the published extension by default', () => {
    const { result } = renderHook(() => useExtension({ autoCheck: false }));
    expect(result.current.extensionId).toMatch(/^[a-p]{32}$/);
  });

  it.each([
    ['nothing answers', () => answer(undefined), 'No response from extension'],
    [
      'the browser reports an error',
      () => {
        runtime.lastError = { message: 'Receiving end does not exist.' };
        answer(undefined);
      },
      'Receiving end does not exist.',
    ],
    [
      'sending fails',
      () =>
        send.mockImplementation(() => {
          throw new Error('Invalid extension id');
        }),
      'Invalid extension id',
    ],
    [
      'sending fails without details',
      () =>
        send.mockImplementation(() => {
          throw 'x';
        }),
      'Failed to connect to extension',
    ],
    [
      'the browser is not Chrome',
      () => vi.stubGlobal('chrome', undefined),
      'Chrome runtime not available',
    ],
  ])('is not installed when %s', async (_, arrange, message) => {
    arrange();
    const result = setup();
    await act(async () => {
      expect(await result.current.checkConnection()).toBe(false);
    });
    expect(result.current).toMatchObject({
      status: 'not-installed',
      isAvailable: false,
      error: message,
    });
  });

  it('is not installed when the answer is not a PONG', async () => {
    answer(failure);
    const result = setup();
    await act(async () => void (await result.current.checkConnection()));
    expect(result.current.status).toBe('not-installed');
  });

  it('gives up after three seconds and can try again', async () => {
    vi.useFakeTimers();
    const result = setup();
    let first!: Promise<boolean>;
    act(() => void (first = result.current.checkConnection()));
    expect(await result.current.checkConnection()).toBe(false);
    expect(send).toHaveBeenCalledOnce();

    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(await first).toBe(false);
    expect(result.current.error).toContain('did not respond');

    answer(PONG);
    await act(async () => {
      expect(await result.current.checkConnection()).toBe(true);
    });
    expect(result.current).toMatchObject({ status: 'connected', error: null });
  });
});

describe('without an extension ID', () => {
  it('fails every call without sending anything', async () => {
    const result = setup({ extensionId: '', autoCheck: true });
    expect(result.current.status).toBe('not-installed');
    await act(async () => {
      expect(await result.current.checkConnection()).toBe(false);
    });
    expect(result.current.error).toContain('not configured');
    expect(await result.current.checkPermission(ORIGIN)).toBe(false);
    expect(await result.current.requestPermission(ORIGIN)).toBe(false);
    expect(await result.current.getGrantedOrigins()).toEqual([]);
    await expect(result.current.executeRequest(SPEC)).rejects.toThrow(
      'not configured'
    );
    expect(send).not.toHaveBeenCalled();
  });
});

describe('executeRequest', () => {
  it('passes the request on and returns the response', async () => {
    const payload = { id: '1', ok: true, status: 200 };
    answer({ type: 'RESPONSE', payload });
    expect(await setup().current.executeRequest(SPEC)).toEqual(payload);
    expect(send.mock.calls[0][1]).toMatchObject({
      type: 'EXECUTE_REQUEST',
      payload: SPEC,
    });
  });

  it('throws the error of the extension with its code', async () => {
    answer(failure);
    await expect(setup().current.executeRequest(SPEC)).rejects.toMatchObject({
      message: 'unreachable',
      code: 'NETWORK_ERROR',
      details: expect.stringContaining('NETWORK_ERROR'),
    });
  });

  it('rejects an answer of the wrong type', async () => {
    answer(PONG);
    await expect(setup().current.executeRequest(SPEC)).rejects.toThrow(
      'Unexpected response type'
    );
  });

  it('allows slow requests up to a minute', async () => {
    vi.useFakeTimers();
    const settled = vi.fn();
    void setup().current.executeRequest(SPEC).catch(settled);
    await vi.advanceTimersByTimeAsync(59_999);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toHaveBeenCalledWith(
      new Error('Extension did not respond in time')
    );
  });
});

describe('cancelling a request', () => {
  const RESPONSE = { type: 'RESPONSE', payload: { id: '1', ok: true, status: 200 } };
  const UNKNOWN_MESSAGE = {
    type: 'ERROR',
    error: { code: 'UNKNOWN_MESSAGE_TYPE', message: 'Unknown message type' },
  };
  const messages = () => send.mock.calls.map(([, { type }]) => type);

  it.each([
    ['1.1.0', { type: 'REQUEST_CANCELLED', payload: { id: '1', cancelled: true } }],
    ['1.0.5', UNKNOWN_MESSAGE],
    ['that is gone', undefined],
  ])('fails at once and ignores the late answer of extension %s', async (_name, reply) => {
    let answerRequest!: (response: unknown) => void;
    send.mockImplementation((_id, message, callback) => {
      if (message.type === 'EXECUTE_REQUEST') answerRequest = callback;
      else callback(reply);
    });
    const controller = new AbortController();
    const outcome = setup()
      .current.executeRequest(SPEC, controller.signal)
      .catch((error) => error);
    controller.abort();
    expect(await outcome).toMatchObject({ code: 'CANCELLED', message: 'Request cancelled' });
    expect(messages()).toEqual(['EXECUTE_REQUEST', 'CANCEL_REQUEST']);
    expect(send.mock.lastCall![1]).toMatchObject({ payload: { id: '1' } });
    answerRequest(RESPONSE);
    expect(messages()).toHaveLength(2);
  });

  it('sends nothing when it was cancelled before', async () => {
    await expect(
      setup().current.executeRequest(SPEC, AbortSignal.abort())
    ).rejects.toMatchObject({ code: 'CANCELLED' });
    expect(send).not.toHaveBeenCalled();
  });

  it('does not cancel a finished request', async () => {
    answer(RESPONSE);
    const controller = new AbortController();
    await setup().current.executeRequest(SPEC, controller.signal);
    controller.abort();
    expect(messages()).toEqual(['EXECUTE_REQUEST']);
  });
});

describe.each([
  ['checkPermission', 'CHECK_PERMISSION'],
  ['requestPermission', 'REQUEST_PERMISSION'],
] as const)('%s', (method, type) => {
  it('asks the extension and remembers a grant', async () => {
    localStorage.setItem(CACHE, '["https://old.test"]');
    answer(status(true));
    const result = setup();
    expect(await result.current[method](ORIGIN)).toBe(true);
    expect(send.mock.calls[0][1]).toMatchObject({
      type,
      payload: { origin: ORIGIN },
    });
    expect(JSON.parse(localStorage.getItem(CACHE)!)).toEqual([
      'https://old.test',
      ORIGIN,
    ]);
    send.mockClear();
    expect(await result.current.checkPermission(ORIGIN)).toBe(true);
    expect(send).not.toHaveBeenCalled();
  });

  it('does not remember a refusal', async () => {
    answer(status(false));
    expect(await setup().current[method](ORIGIN)).toBe(false);
    expect(localStorage.getItem(CACHE)).toBeNull();
  });

  it.each([
    ['an unexpected answer', () => answer(PONG)],
    ['an error', () => answer(failure)],
    ['no answer', () => answer(undefined)],
  ])('is false after %s', async (_, arrange) => {
    arrange();
    const result = setup();
    await act(async () => {
      expect(await result.current[method](ORIGIN)).toBe(false);
    });
    expect(localStorage.getItem(CACHE)).toBeNull();
  });

  it('works with a damaged or read-only cache', async () => {
    localStorage.setItem(CACHE, '{oops');
    answer(status(true));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(await setup().current[method](ORIGIN)).toBe(true);
  });
});

describe('requestPermission prompt', () => {
  it('waits while the user decides', async () => {
    vi.useFakeTimers();
    let reply!: (response?: unknown) => void;
    send.mockImplementation((_id, _message, callback) => void (reply = callback));
    const result = setup();
    const granted = result.current.requestPermission(ORIGIN);
    await vi.advanceTimersByTimeAsync(30_000);
    reply(status(true));
    expect(await granted).toBe(true);
    expect(result.current.error).toBeNull();
    expect(JSON.parse(localStorage.getItem(CACHE)!)).toEqual([ORIGIN]);
  });

  it('gives up after a minute', async () => {
    vi.useFakeTimers();
    const result = setup();
    let granted: boolean | undefined;
    await act(async () => {
      void result.current.requestPermission(ORIGIN).then((value) => (granted = value));
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(granted).toBe(false);
    expect(result.current.error).toContain('did not respond');
  });
});

describe('requestPermission errors', () => {
  it.each([
    ['the extension', () => answer(failure), 'unreachable'],
    ['the connection', () => answer(undefined), 'No response from extension'],
    [
      'an unknown source',
      () =>
        send.mockImplementation(() => {
          throw 'x';
        }),
      'Permission request failed',
    ],
  ])('shows the message from %s', async (_, arrange, message) => {
    arrange();
    const result = setup();
    await act(async () => void (await result.current.requestPermission(ORIGIN)));
    expect(result.current.error).toBe(message);
  });
});

describe('getGrantedOrigins', () => {
  it('returns the list of the extension', async () => {
    answer({ type: 'GRANTED_ORIGINS', payload: { origins: [ORIGIN] } });
    expect(await setup().current.getGrantedOrigins()).toEqual([ORIGIN]);
  });

  it.each([PONG, undefined])('is empty after the answer %j', async (response) => {
    answer(response);
    expect(await setup().current.getGrantedOrigins()).toEqual([]);
  });
});
