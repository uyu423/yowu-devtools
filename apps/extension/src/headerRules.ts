/**
 * Header rules (declarativeNetRequest) that bypass CORS for a target domain.
 *
 * A rule also affects other websites that call the same domain, and Chrome does
 * not support limiting it to the extension with initiatorDomains. So a rule
 * exists only while the extension has a request running to its domain.
 */

const FIRST_RULE_ID = 1000;

interface ActiveRule {
  id: number;
  /** Number of running requests that need the rule */
  users: number;
}

const activeRules = new Map<string, ActiveRule>();

/** All changes run one after the other, so that they cannot undo each other */
let lastChange: Promise<unknown> = Promise.resolve();

function serialize<T>(change: () => Promise<T>): Promise<T> {
  const result = lastChange.then(change);
  lastChange = result.catch(() => {});
  return result;
}

function getFreeRuleId(): number {
  const usedIds = new Set([...activeRules.values()].map((rule) => rule.id));
  let id = FIRST_RULE_ID;
  while (usedIds.has(id)) id++;
  return id;
}

function createRule(id: number, domain: string): chrome.declarativeNetRequest.Rule {
  const { RuleActionType, HeaderOperation, ResourceType } = chrome.declarativeNetRequest;
  return {
    id,
    priority: 1,
    action: {
      type: RuleActionType.MODIFY_HEADERS,
      requestHeaders: [
        { header: 'origin', operation: HeaderOperation.REMOVE },
        { header: 'sec-fetch-site', operation: HeaderOperation.SET, value: 'none' },
        { header: 'sec-fetch-mode', operation: HeaderOperation.SET, value: 'cors' },
      ],
    },
    condition: {
      requestDomains: [domain],
      resourceTypes: [ResourceType.XMLHTTPREQUEST, ResourceType.OTHER],
    },
  };
}

async function addUser(domain: string): Promise<void> {
  let rule = activeRules.get(domain);
  if (!rule) {
    rule = { id: getFreeRuleId(), users: 0 };
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [rule.id],
      addRules: [createRule(rule.id, domain)],
    });
    activeRules.set(domain, rule);
  }
  rule.users++;
}

async function removeUser(domain: string): Promise<void> {
  activeRules.get(domain)!.users--;

  // Includes rules that Chrome failed to remove earlier
  const unused = [...activeRules].filter(([, rule]) => rule.users === 0);
  if (unused.length === 0) return;
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: unused.map(([, rule]) => rule.id),
  });
  unused.forEach(([unusedDomain]) => activeRules.delete(unusedDomain));
}

/**
 * Run a task while the rule for the domain is active. Without the rule the
 * request may still succeed, so a failure to add it does not stop the task.
 */
export async function withHeaderRule<T>(
  domain: string,
  task: () => Promise<T>
): Promise<T> {
  const added = await serialize(() => addUser(domain)).then(
    () => true,
    () => {
      console.error('[Extension] Failed to add a header rule');
      return false;
    }
  );
  try {
    return await task();
  } finally {
    if (added) {
      await serialize(() => removeUser(domain)).catch(() =>
        console.error('[Extension] Failed to remove a header rule')
      );
    }
  }
}

/**
 * Remove rules that are left when Chrome stopped the service worker during a
 * request. Must be called before the first request.
 */
export function removeStaleRules(): Promise<void> {
  return serialize(async () => {
    const rules = await chrome.declarativeNetRequest.getDynamicRules();
    if (rules.length === 0) return;
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: rules.map((rule) => rule.id),
    });
  }).catch(() => console.error('[Extension] Failed to remove old header rules'));
}
