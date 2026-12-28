/**
 * Yowu DevTools Companion - Service Worker
 *
 * This service worker handles messages from the WebApp (tools.yowu.dev)
 * and executes cross-origin requests on behalf of the user.
 *
 * Design Principles:
 * - Event-driven: Only activates when messages are received
 * - Stateless: Permissions managed via chrome.permissions API
 * - Security first: Validates all origins and messages
 */

import {
  type ExtensionResponse,
  type WebAppMessage,
  ERROR_CODES,
} from '@yowu-devtools/shared';
import { removeStaleRules } from './headerRules';
import { handleMessage, isOriginAllowed } from './messages';

chrome.runtime.onMessageExternal.addListener(
  (
    message: WebAppMessage,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: ExtensionResponse) => void
  ) => {
    if (!isOriginAllowed(sender.origin)) {
      console.warn(
        '[Extension] Rejected message from unauthorized origin:',
        sender.origin
      );
      sendResponse({
        type: 'ERROR',
        error: {
          code: ERROR_CODES.ORIGIN_NOT_ALLOWED,
          message: `Origin ${sender.origin} is not allowed to communicate with this extension`,
        },
      });
      return true;
    }

    handleMessage(message)
      .then(sendResponse)
      .catch((error) => {
        console.error('[Extension] Failed to handle message');
        sendResponse({
          type: 'ERROR',
          error: {
            code: ERROR_CODES.NETWORK_ERROR,
            message: error instanceof Error ? error.message : 'Unknown error',
          },
        });
      });

    // Return true to indicate async response
    return true;
  }
);

// Open options page when toolbar icon is clicked
chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage();
});

removeStaleRules();
