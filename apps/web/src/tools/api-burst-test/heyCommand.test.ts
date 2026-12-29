import { describe, expect, it } from 'vitest';
import { createKeyValueItem as row } from '@/lib/http/editableRequest';
import { toHeyCommand } from './heyCommand';
import { DEFAULT_STATE } from './state';
import type { ApiBurstTestState } from './types';

const command = (state: Partial<ApiBurstTestState>) =>
  toHeyCommand({ ...DEFAULT_STATE, url: 'https://a.test/x', ...state });

describe('toHeyCommand', () => {
  it('builds a command for a plain GET run', () => {
    expect(command({})).toBe('hey -n 100 -c 5 -t 10 "https://a.test/x"');
  });

  it('builds a command with every option', () => {
    expect(
      command({
        url: 'https://a.test/x?v=1',
        method: 'POST',
        concurrency: 4,
        useHttp2: true,
        loadMode: { type: 'duration', n: 1, durationMs: 15_000 },
        rateLimit: { type: 'global', qps: 100 }, // hey limits each worker: 100 / 4
        timeoutMs: 20_000, // the hey default
        headers: [row('X-A', 'say "hi"'), row('X-Off', '1', false)],
        params: [row('q', 'a b')],
        body: { mode: 'json', text: '{"a":"\\n"}' },
      })
    ).toBe(
      'hey -z 15s -c 4 -q 25 -h2 -m POST -H "X-A: say \\"hi\\"" ' +
        '-d "{\\"a\\":\\"\\\\n\\"}" -T "application/json" "https://a.test/x?v=1&q=a%20b"'
    );
  });

  it('uses the per-worker rate as is and starts a query when needed', () => {
    const text = command({
      rateLimit: { type: 'perWorker', qps: 30 },
      params: [row('q', '1')],
    });
    expect(text).toContain(' -q 30 ');
    expect(text).toContain('"https://a.test/x?q=1"');
  });

  it('sets the form content type unless a header or a raw body decides', () => {
    const form = {
      method: 'POST' as const,
      body: { mode: 'form' as const, text: 'a=1' },
    };
    expect(command(form)).toContain(
      '-d "a=1" -T "application/x-www-form-urlencoded"'
    );
    expect(
      command({ ...form, headers: [row('content-type', 'text/plain')] })
    ).not.toContain('-T');
    expect(
      command({ ...form, body: { mode: 'raw', text: 'a=1' } })
    ).not.toContain('-T');
  });

  it('leaves out the body for GET', () => {
    expect(command({ body: { mode: 'raw', text: 'x' } })).not.toContain('-d');
  });

  it('protects special characters from the shell', () => {
    const text = command({
      url: 'https://a.test/$HOME?a=`id`',
      method: 'POST',
      headers: [row('X-A', '$(id) wow!')],
      body: { mode: 'raw', text: '`id` $PATH \\' },
    });
    expect(text).toContain(String.raw`-H "X-A: \$(id) wow"'!'""`);
    expect(text).toContain('-d "\\`id\\` \\$PATH \\\\"');
    expect(text).toContain('"https://a.test/\\$HOME?a=\\`id\\`"');
  });

  it('rounds the timeout up to whole seconds, which is all hey accepts', () => {
    expect(command({ timeoutMs: 2500 })).toContain(' -t 3 ');
    // -t 0 would mean no timeout
    expect(command({ timeoutMs: 100 })).toContain(' -t 1 ');
  });

  it.each([
    [10, 4, '2.5'],
    [10, 6, '1.666666'],
    [1, 50, '0.02'],
  ])(
    'never exceeds %d requests per second with %d workers',
    (qps, concurrency, rate) => {
      expect(
        command({ rateLimit: { type: 'global', qps }, concurrency })
      ).toContain(` -q ${rate} `);
    }
  );

  it('puts parameters before a fragment', () => {
    expect(
      command({ url: 'https://a.test/x#top', params: [row('q', '1')] })
    ).toContain('"https://a.test/x?q=1#top"');
  });
});
