import type { ExtensionResponse } from '@yowu-devtools/shared';
import { vi } from 'vitest';

type Rule = chrome.declarativeNetRequest.Rule;
type RuleUpdate = chrome.declarativeNetRequest.UpdateRuleOptions;
type ExternalListener = (
  message: unknown,
  sender: { origin?: string },
  sendResponse: (response: ExtensionResponse) => void
) => boolean;

const WEB_APP = 'https://tools.yowu.dev';

/** In-memory version of the Chrome APIs that the extension uses */
export function createFakeChrome({
  origins = [],
  rules = [],
}: { origins?: string[]; rules?: Rule[] } = {}) {
  const granted = new Set(origins.map((origin) => `${origin}/*`));
  const activeRules = new Map(rules.map((rule) => [rule.id, rule]));
  let onMessage: ExternalListener;
  let onIconClick: () => void;
  const permissionListeners: Array<() => void> = [];
  const notify = () => permissionListeners.forEach((listener) => listener());

  const chrome = {
    runtime: {
      id: 'extension-id',
      openOptionsPage: vi.fn(),
      getManifest: () => ({ version: '9.8.7' }),
      onMessageExternal: {
        addListener: (listener: ExternalListener) => void (onMessage = listener),
      },
    },
    action: {
      onClicked: {
        addListener: (listener: () => void) => void (onIconClick = listener),
      },
    },
    permissions: {
      contains: vi.fn(async ({ origins }: { origins: string[] }) =>
        origins.every((origin) => granted.has(origin))
      ),
      request: vi.fn(async ({ origins }: { origins: string[] }) => {
        origins.forEach((origin) => granted.add(origin));
        notify();
        return true;
      }),
      remove: vi.fn(async ({ origins }: { origins: string[] }) => {
        const removed = origins.map((origin) => granted.delete(origin));
        notify();
        return removed.every(Boolean);
      }),
      getAll: vi.fn(async (): Promise<{ origins?: string[] }> => ({
        origins: [...granted],
      })),
      onAdded: {
        addListener: (listener: () => void) => permissionListeners.push(listener),
      },
      onRemoved: {
        addListener: (listener: () => void) => permissionListeners.push(listener),
      },
    },
    declarativeNetRequest: {
      RuleActionType: { MODIFY_HEADERS: 'modifyHeaders' },
      HeaderOperation: { REMOVE: 'remove', SET: 'set' },
      ResourceType: { XMLHTTPREQUEST: 'xmlhttprequest', OTHER: 'other' },
      getDynamicRules: vi.fn(async () => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        return [...activeRules.values()];
      }),
      updateDynamicRules: vi.fn(
        async ({ removeRuleIds = [], addRules = [] }: RuleUpdate) => {
          // Chrome applies a change some time after the call
          await new Promise((resolve) => setTimeout(resolve, 1));
          removeRuleIds.forEach((id) => activeRules.delete(id));
          addRules.forEach((rule) => {
            if (activeRules.has(rule.id)) throw new Error('Duplicate rule ID');
            activeRules.set(rule.id, rule);
          });
        }
      ),
    },
  };

  return {
    chrome,
    granted,
    /** Domains whose requests are currently modified */
    activeDomains: () =>
      [...activeRules.values()].flatMap((rule) => rule.condition.requestDomains!),
    activeRules,
    clickIcon: () => onIconClick(),
    /** Sends a message as a web page does and returns the answer */
    send: (message: unknown, origin: string | undefined = WEB_APP) =>
      new Promise<ExtensionResponse>((resolve) => {
        onMessage(message, { origin }, resolve);
      }),
  };
}

export type FakeChrome = ReturnType<typeof createFakeChrome>;
