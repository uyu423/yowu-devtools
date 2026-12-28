import { beforeEach, describe, expect, it, vi } from 'vitest';

type Analytics = typeof import('./analytics');

function visit(url: string, nav: Partial<Navigator> = {}) {
  const { hostname, href } = new URL(url);
  vi.stubGlobal('location', { hostname, href });
  vi.stubGlobal('navigator', nav);
}

const sent = () =>
  (window.dataLayer ?? []).map((args) => Array.from(args as IArguments));
const events = (name: string) =>
  sent().filter(([command, event]) => command === 'event' && event === name);

describe('analytics', () => {
  let analytics: Analytics;

  beforeEach(async () => {
    vi.unstubAllGlobals();
    vi.resetModules();
    delete window.dataLayer;
    document.head.innerHTML = '';
    analytics = await import('./analytics');
  });

  it.each([
    ['another host', 'http://localhost:5173/json/', {}],
    ['Global Privacy Control', 'https://tools.yowu.dev/', { globalPrivacyControl: true }],
    ['Do Not Track', 'https://tools.yowu.dev/', { doNotTrack: '1' }],
  ])('sends nothing with %s', (_, url, nav) => {
    visit(url, nav);
    analytics.startAnalytics();
    analytics.trackPageView('json', 'en-US');
    analytics.trackToolUse('json');
    expect(window.dataLayer).toBeUndefined();
    expect(document.querySelector('script')).toBeNull();
  });

  it('never includes shared input in what it sends', () => {
    visit('https://tools.yowu.dev/json/?d=SECRET#d=SECRET');
    analytics.startAnalytics();
    analytics.trackPageView('home', 'ko-KR');
    analytics.trackPageView('json', 'ko-KR');
    analytics.trackToolUse('json');
    expect(JSON.stringify(sent())).not.toContain('SECRET');
    expect(events('page_view')[0][2]).toMatchObject({
      page_location: 'https://tools.yowu.dev/json/',
      tool_id: 'json',
      ui_locale: 'ko-KR',
    });
  });

  it('asks for consent before the first event', () => {
    visit('https://tools.yowu.dev/');
    analytics.startAnalytics();
    expect(sent()[0]).toMatchObject([
      'consent',
      'default',
      { analytics_storage: 'denied', region: expect.arrayContaining(['DE', 'GB']) },
    ]);
  });

  it('leaves the first page view to gtag.js and sends later ones', () => {
    visit('https://tools.yowu.dev/');
    analytics.startAnalytics();
    analytics.trackPageView('home', 'en-US');
    expect(events('page_view')).toHaveLength(0);
    analytics.trackPageView('json', 'en-US');
    expect(events('page_view')).toHaveLength(1);
  });

  it('loads once and counts each tool once', () => {
    visit('https://tools.yowu.dev/');
    analytics.startAnalytics();
    analytics.startAnalytics();
    analytics.trackToolUse('json');
    analytics.trackToolUse('json');
    analytics.trackToolUse('yaml');
    expect(document.querySelectorAll('script')).toHaveLength(1);
    expect(events('tool_use').map((e) => e[2])).toEqual([
      { tool_id: 'json' },
      { tool_id: 'yaml' },
    ]);
  });
});
