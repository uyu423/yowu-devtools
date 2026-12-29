/**
 * Chrome Extension Constants and Types
 *
 * Shared constants for the Yowu DevTools Companion extension.
 */

/**
 * Chrome Extension ID for Yowu DevTools Companion (Production)
 *
 * This is the production extension ID used as a fallback when VITE_EXTENSION_ID
 * environment variable is not set.
 *
 * apps/extension/README.md tells how to use an extension you built yourself.
 *
 * Update this value if the production extension ID changes.
 */
export const EXTENSION_ID = 'jmkojnlpffcdelhhefnnjgbgffiaigce';

/**
 * Chrome Web Store URL for the extension
 */
export const EXTENSION_STORE_URL = `https://chromewebstore.google.com/detail/yowu-devtools-companion/${EXTENSION_ID}`;

/**
 * Extension connection status
 */
export type ExtensionStatus =
  | 'not-installed'
  | 'permission-required'
  | 'connected'
  | 'checking';

