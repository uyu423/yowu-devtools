import { describe, expect, it, vi } from 'vitest';
import { cn, isMobileDevice } from './utils';

describe('cn', () => {
  it('drops falsy values and lets the last conflicting class win', () => {
    expect(cn('p-2 text-sm', false, null, { 'p-4': true, hidden: false })).toBe(
      'text-sm p-4'
    );
  });
});

describe('isMobileDevice', () => {
  const DESKTOP = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0';
  const visit = (nav: object, narrow = false) => {
    vi.stubGlobal('navigator', nav);
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: narrow && query === '(max-width: 768px)',
    }));
    return isMobileDevice();
  };

  it('recognises phones and tablets by user agent', () => {
    expect(visit({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)' })).toBe(
      true
    );
    expect(visit({ userAgent: 'Mozilla/5.0 (Linux; Android 15)' })).toBe(true);
  });

  it('treats a desktop browser as mobile only when the screen is narrow', () => {
    expect(visit({ userAgent: DESKTOP })).toBe(false);
    expect(visit({ userAgent: DESKTOP }, true)).toBe(true);
  });

  it('falls back to older identification when there is no user agent', () => {
    expect(visit({ userAgent: '', vendor: 'BlackBerry' })).toBe(true);
    vi.stubGlobal('opera', 'Opera Mini/8.0');
    expect(visit({ userAgent: '' })).toBe(true);
    vi.stubGlobal('opera', undefined);
    expect(visit({ userAgent: '' })).toBe(false);
  });
});
