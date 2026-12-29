// Tells search engines which pages a deploy changed: https://www.indexnow.org
// indexnow-cli.ts runs this in the deploy workflow, directly with Node, so it
// must not import anything that needs the build.

/**
 * Not a secret: the protocol proves ownership of the site by publishing the key
 * at /<key>.txt. To change it, replace it here; the build writes the file.
 */
export const INDEXNOW_KEY = '7c1e94b05fa8432d9e60b3d7285fc41a';

export const SITE = 'https://tools.yowu.dev';

/** Published with the site, so that the next deploy can compare with it. */
export const PAGE_DATES_FILE = 'page-dates.json';

// One submission is enough: the participating engines, among them Bing and
// Naver, share the addresses they receive with each other.
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const REQUEST_TIMEOUT = 10_000;
// GitHub Pages lets caches keep files for 10 minutes
const LIVE_CHECKS = 41;
const LIVE_INTERVAL = 15_000;

export interface Tools {
  fetch: typeof fetch;
  log: (message: string) => void;
  sleep: (ms: number) => Promise<unknown>;
  requestTimeout?: number;
}

const messageOf = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

/** Reads a file of the live site, past the caches as far as possible. */
async function fetchLive(
  file: string,
  { fetch, requestTimeout = REQUEST_TIMEOUT }: Tools
): Promise<string> {
  const response = await fetch(`${SITE}/${file}?t=${Date.now()}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(requestTimeout),
  });
  if (!response.ok) throw new Error(`/${file} answered ${response.status}`);
  return response.text();
}

/**
 * Addresses of the pages that are new or have other texts than on the live
 * site. Call it before the deploy. Empty when the live state is unknown.
 * @param dates - page-dates.json of the new build
 */
export async function findChangedPages(
  dates: Readonly<Record<string, string>>,
  tools: Tools
): Promise<string[]> {
  let live: unknown;
  try {
    live = JSON.parse(await fetchLive(PAGE_DATES_FILE, tools));
    if (typeof live !== 'object' || live === null || !('/' in live)) {
      throw new Error(`/${PAGE_DATES_FILE} has no page dates`);
    }
  } catch (error) {
    tools.log(
      `IndexNow: state of the live site unknown, nothing will be submitted (${messageOf(error)})`
    );
    return [];
  }
  const known = live as Record<string, unknown>;
  // "2026-12-29 1a2b3c4d": only the hash tells whether the texts changed
  const hash = (entry: unknown) => String(entry).split(' ')[1];
  const changed = Object.keys(dates).filter(
    (address) => hash(known[address]) !== hash(dates[address])
  );
  tools.log(
    `IndexNow: ${changed.length} of ${Object.keys(dates).length} pages changed`
  );
  return changed;
}

/** True when the key file and this build, or a later one, are live. */
async function isLive(buildTime: string, tools: Tools): Promise<boolean> {
  try {
    const [version, key] = await Promise.all([
      fetchLive('version.json', tools),
      fetchLive(`${INDEXNOW_KEY}.txt`, tools),
    ]);
    // ISO dates in UTC: the order of the strings is the order in time
    return JSON.parse(version).buildTime >= buildTime && key === INDEXNOW_KEY;
  } catch {
    return false;
  }
}

/**
 * Submits the pages once the new build is live. Never throws: a failed
 * submission is only logged.
 * @param buildTime - from version.json of the new build
 */
export async function submitPages(
  addresses: readonly string[],
  buildTime: string,
  tools: Tools
): Promise<void> {
  const { fetch, log, sleep, requestTimeout = REQUEST_TIMEOUT } = tools;
  if (addresses.length === 0) {
    log('IndexNow: no changed pages, nothing submitted');
    return;
  }

  for (let check = 1; !(await isLive(buildTime, tools)); check++) {
    if (check === LIVE_CHECKS) {
      log(
        `::warning::IndexNow: build ${buildTime} or the key file is not live after ${check} checks, ${addresses.length} addresses not submitted`
      );
      return;
    }
    await sleep(LIVE_INTERVAL);
  }

  try {
    const { status } = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: new URL(SITE).host,
        key: INDEXNOW_KEY,
        keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`,
        urlList: addresses.map((address) => `${SITE}${address}`),
      }),
      signal: AbortSignal.timeout(requestTimeout),
    });
    const accepted = status === 200 || status === 202;
    const reason = status === 429 ? ' (too many requests)' : '';
    log(
      accepted
        ? `IndexNow: status ${status}, ${addresses.length} addresses accepted`
        : `::warning::IndexNow: status ${status}${reason}, ${addresses.length} addresses not accepted`
    );
  } catch (error) {
    log(
      `::warning::IndexNow: no status, request failed (${messageOf(error)}), ${addresses.length} addresses not accepted`
    );
  }
}
