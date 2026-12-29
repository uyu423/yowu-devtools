import { isRecord, parseJson, safeLocalStorage } from './safeStorage';
import { buildRememberKeyKey, buildToolStateKey } from './storageKeys';

/**
 * Where the secret key of a tool is kept, such as the key of an HMAC: in memory until
 * the page is closed or reloaded, and in localStorage only if the user has asked for it.
 */

interface KeyOfVisit {
  value: string;
  /** Up to v1.17 the key was always stored. This one was, and has been removed. */
  isLegacy: boolean;
}

const keysOfVisit = new Map<string, KeyOfVisit>();

/** Not a part of the state of the tool, so that a share link cannot turn it on */
export const isKeyRemembered = (toolId: string) =>
  safeLocalStorage.read(buildRememberKeyKey(toolId)) === 'true';

export function setKeyRemembered(toolId: string, isRemembered: boolean) {
  const storageKey = buildRememberKeyKey(toolId);
  if (isRemembered) safeLocalStorage.write(storageKey, 'true');
  else safeLocalStorage.remove(storageKey);
}

function without<T extends object>(state: T, field: string): Partial<T> {
  const rest: Partial<T> = { ...state };
  delete rest[field as keyof T];
  return rest;
}

/** The part of a state that may be stored. The key stays in memory instead. */
export function keepKey<T extends object>(
  toolId: string,
  field: string,
  state: T
): Partial<T> {
  if (isKeyRemembered(toolId)) return state;
  const value = String(state[field as keyof T] ?? '');
  const previous = keysOfVisit.get(toolId);
  keysOfVisit.set(toolId, {
    value,
    isLegacy: previous?.isLegacy === true && previous.value === value,
  });
  return without(state, field);
}

/** Adds the key of this visit to a stored state */
export function restoreKey<T extends object>(
  toolId: string,
  field: string,
  stored: T
): T {
  const key = keysOfVisit.get(toolId);
  return key && !isKeyRemembered(toolId)
    ? { ...stored, [field]: key.value }
    : stored;
}

/** The stored data with a key that must not be there, or null */
function readLegacy(toolId: string, field: string) {
  if (isKeyRemembered(toolId)) return null;
  const text = safeLocalStorage.read(buildToolStateKey(toolId));
  if (text === null) return null;
  return parseJson(text, (data) => {
    if (!isRecord(data) || !isRecord(data.state)) return null;
    const value = data.state[field];
    return typeof value === 'string' && value
      ? { value, data, state: data.state }
      : null;
  });
}

/** A key that an earlier version has stored, also after it has been removed */
export function getLegacyKey(toolId: string, field: string): string | null {
  const key = keysOfVisit.get(toolId);
  return (
    readLegacy(toolId, field)?.value ?? (key?.isLegacy ? key.value : null)
  );
}

/**
 * Takes a key out of the stored data and keeps it for this visit. Everything else in
 * the data stays as it is.
 */
export function removeLegacyKey(toolId: string, field: string) {
  const legacy = readLegacy(toolId, field);
  if (!legacy) return;
  keysOfVisit.set(toolId, { value: legacy.value, isLegacy: true });
  safeLocalStorage.write(
    buildToolStateKey(toolId),
    JSON.stringify({ ...legacy.data, state: without(legacy.state, field) }),
    { isSilent: true }
  );
}

/** For tests: like a new visit */
export const forgetKeys = () => keysOfVisit.clear();
