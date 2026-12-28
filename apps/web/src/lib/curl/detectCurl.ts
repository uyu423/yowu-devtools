/**
 * Detect if pasted text is a cURL command
 */

/**
 * Check if text is a cURL command
 * - Its first word is "curl" or "curl.exe"
 * - A shell prompt ("$ ") in front of it is ignored
 */
export function isCurlCommand(text: string): boolean {
  return /^\s*(?:\$\s+)?curl(?:\.exe)?(?:[\s\\^]|$)/.test(text);
}
