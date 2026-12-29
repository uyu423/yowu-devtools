import { act, fireEvent, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { processSql } from '@/tools/sql/process';
import { convert } from '@/tools/properties-yaml/convert';
import { stubDirectWorker } from './directWorker';
import { stubRegexWorker } from './regexWorker';
import { fetchSiteFile } from './sitePages';

/** How to get the page of a tool to a state with a result on it, without typing */
interface ToolResult {
  /** Stored by an earlier visit */
  state?: object;
  /** Replaces what jsdom does not have */
  prepare?: () => void;
  /** Clicks and chosen files */
  start?: () => void | Promise<void>;
  /** True once the result is on the page */
  isShown: () => boolean;
}

/** All text of the page, also the values of fields */
const pageText = () =>
  [
    document.body.textContent,
    ...Array.from(
      document.querySelectorAll<HTMLInputElement>('input, textarea'),
      (field) => field.value
    ),
  ].join('\n');

const shows = (expected: string | RegExp) => () =>
  typeof expected === 'string'
    ? pageText().includes(expected)
    : expected.test(pageText());

const click = (name: string | RegExp) =>
  void fireEvent.click(screen.getByRole('button', { name }));

/** Answers requests to example servers; other addresses are files of the site */
function stubServers() {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL) =>
      String(input).startsWith('https://api.')
        ? Promise.resolve(
            new Response('{"id":1,"name":"Ada"}', {
              headers: { 'content-type': 'application/json' },
            })
          )
        : fetchSiteFile(String(input))
    )
  );
}

/** The file field of a studio, filled as by the file dialog */
const choose = (file: File) =>
  void fireEvent.change(document.querySelector('input[type="file"]')!, {
    target: { files: [file] },
  });

function stubPictures() {
  URL.createObjectURL = vi.fn(() => 'blob:picture');
  URL.revokeObjectURL = vi.fn();
  vi.stubGlobal(
    'Image',
    class {
      onload?: () => void;
      width = 1000;
      height = 500;
      set src(_url: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
  } as unknown as null);
}

function stubVideos() {
  URL.createObjectURL = vi.fn(() => 'blob:video');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLMediaElement.prototype, 'src', 'set').mockImplementation(function (
    this: HTMLMediaElement
  ) {
    setTimeout(() =>
      act(() => void this.dispatchEvent(new Event('loadedmetadata')))
    );
  });
  vi.spyOn(HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(1920);
  vi.spyOn(HTMLVideoElement.prototype, 'videoHeight', 'get').mockReturnValue(1080);
  vi.spyOn(HTMLMediaElement.prototype, 'duration', 'get').mockReturnValue(60);
}

/** Signed example of jwt.io */
const TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

/** Keyed by the id of the tool */
export const TOOL_RESULTS: Record<string, ToolResult> = {
  json: {
    state: { input: '{"name":"Ada","list":[1,2]}' },
    isShown: () => !!document.querySelector('.json-tree-view [role="listitem"]'),
  },
  url: { state: { input: 'a b' }, isShown: shows('a%20b') },
  base64: { state: { input: 'hello' }, isShown: shows('aGVsbG8=') },
  time: {
    state: { epochInput: '0', epochUnit: 's' },
    isShown: shows('1970-01-01T'),
  },
  yaml: { state: { source: 'name: Ada' }, isShown: shows('"name": "Ada"') },
  diff: {
    state: { left: 'one\ntwo', right: 'one\nthree' },
    isShown: () => !!document.querySelector('[translate="no"].overflow-x-auto'),
  },
  cron: {
    state: { expression: '0 9 * * 1' },
    isShown: () => !!document.querySelector('.max-h-96 li'),
  },
  'jwt-decoder': { state: { token: TOKEN }, isShown: shows('1234567890') },
  'jwt-encoder': { isShown: shows(/eyJ[\w-]+\.eyJ/) },
  hash: { state: { text: 'abc' }, isShown: shows('ba7816bf') },
  'url-parser': {
    state: { input: 'https://example.com/a?q=b%20c' },
    isShown: () => !!document.querySelector('tbody td'),
  },
  uuid: {
    isShown: shows(/[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[\da-f]{4}-[\da-f]{12}/),
  },
  password: {
    isShown: () => !!document.querySelector('li code[translate="no"]'),
  },
  regex: {
    prepare: () => void stubRegexWorker(),
    state: {
      pattern: 'a',
      flags: { g: true, i: false, m: false, s: false, u: false, y: false },
      text: 'banana',
    },
    isShown: shows('Matches (3)'),
  },
  'string-length': {
    state: { input: 'a'.repeat(4321) },
    isShown: shows('4,321'),
  },
  'api-diff': {
    prepare: stubServers,
    state: {
      domainA: 'https://api.a.test',
      domainB: 'https://api.b.test',
      path: '/users',
    },
    start: () => click(/^Execute/),
    isShown: shows('Responses are identical'),
  },
  'curl-parser': {
    state: { input: "curl -H 'Accept: */*' 'https://example.com/a?b=1'" },
    isShown: () => !!document.querySelector('tbody td'),
  },
  'api-tester': {
    prepare: stubServers,
    state: { url: 'https://api.example.test/users' },
    start: () => click('Send'),
    isShown: shows('200 OK'),
  },
  'image-studio': {
    prepare: stubPictures,
    start: () => choose(new File(['x'], 'photo.png', { type: 'image/png' })),
    isShown: shows('1000 × 500'),
  },
  sql: {
    prepare: () => stubDirectWorker(processSql),
    state: { source: 'select name from users' },
    isShown: shows(/SELECT\s+name/),
  },
  'video-studio': {
    prepare: stubVideos,
    start: () => choose(new File(['x'], 'clip.mp4', { type: 'video/mp4' })),
    isShown: shows('1920 × 1080'),
  },
  'properties-yaml': {
    prepare: () => stubDirectWorker(convert),
    state: { source: 'app.name=Ada' },
    isShown: shows('name: Ada'),
  },
  'api-burst-test': {
    prepare: stubServers,
    state: {
      url: 'https://api.example.test/health',
      loadMode: { type: 'requests', n: 5, durationMs: 1000 },
    },
    start: () => {
      click('Run');
      fireEvent.click(
        screen.getByRole('checkbox', { name: /I have permission/ })
      );
      fireEvent.click(screen.getByRole('checkbox', { name: /my IP address/ }));
      click('I Understand, Run Test');
    },
    isShown: () => !!screen.queryByRole('tab', { name: 'Details' }),
  },
};
