/**
 * Host permissions, managed by Chrome
 */

/**
 * Get permission patterns for an origin, including parent domains for cookie access
 * e.g., "https://api.sub.example.com" ->
 *   ["https://api.sub.example.com/*", "https://*.sub.example.com/*", "https://*.example.com/*"]
 */
function getPermissionPatterns(origin: string): string[] {
  const { hostname, protocol } = new URL(origin);
  const parts = hostname.split('.');
  const patterns = [`${origin}/*`];
  for (let i = 1; i < parts.length - 1; i++) {
    patterns.push(`${protocol}//*.${parts.slice(i).join('.')}/*`);
  }
  return patterns;
}

export async function hasPermission(origin: string): Promise<boolean> {
  try {
    return await chrome.permissions.contains({ origins: [`${origin}/*`] });
  } catch {
    return false;
  }
}

export async function requestPermission(origin: string): Promise<boolean> {
  try {
    return await chrome.permissions.request({
      origins: getPermissionPatterns(origin),
    });
  } catch {
    console.error('[Extension] Permission request failed');
    return false;
  }
}

export async function revokePermission(origin: string): Promise<boolean> {
  try {
    return await chrome.permissions.remove({ origins: [`${origin}/*`] });
  } catch {
    return false;
  }
}

export async function getGrantedOrigins(): Promise<string[]> {
  try {
    const { origins = [] } = await chrome.permissions.getAll();
    return origins
      .filter((origin) => origin !== '<all_urls>')
      .map((origin) => origin.replace(/\/\*$/, ''));
  } catch {
    return [];
  }
}
