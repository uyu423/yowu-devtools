import type { RequestBody } from '@yowu-devtools/shared';
import { toRequestSpec, toResponse, type ExtensionClient } from '@/lib/http';
import type { RequestExecutor } from './engine';

const toRequestBody = (body: RequestInit['body'], contentType: string): RequestBody => {
  if (!body) return { kind: 'none' };
  const kind = contentType.includes('application/json') ? 'json' : 'text';
  return { kind, text: String(body) };
};

/** Executor of the engine that sends every request through the extension */
export const createExtensionExecutor =
  (executeRequest: ExtensionClient['executeRequest'], includeCookies: boolean): RequestExecutor =>
  async (url, options, timeoutMs) => {
    const headers = Object.entries((options.headers ?? {}) as Record<string, string>).map(
      ([key, value]) => ({ key, value, enabled: true })
    );
    const contentType = headers.find((h) => h.key.toLowerCase() === 'content-type')?.value ?? '';
    const spec = toRequestSpec({
      method: options.method ?? 'GET',
      url,
      headers,
      body: toRequestBody(options.body, contentType),
      timeoutMs,
      credentials: includeCookies ? 'include' : 'omit',
      includeCookies,
    });
    return toResponse(await executeRequest(spec, options.signal ?? undefined));
  };
