import { useCallback, useState, useEffect, useRef } from 'react';
import { useLocation, type Location } from 'react-router-dom';
import { toast } from 'sonner';
import { getToolById } from '../tools';
import { useI18n } from './useI18nHooks';
import { writeToClipboard } from '@/lib/clipboard';
import { MAX_SHARE_URL_LENGTH } from '@/lib/constants';
import { isRecord, safeLocalStorage } from '@/lib/safeStorage';
import { buildToolStateKey } from '@/lib/storageKeys';
import { trackToolUse } from '@/lib/analytics';
import {
  buildShareHash,
  decodeSharePayload,
  hasSharedPayload,
  measureShareHash,
  readSharePayload,
} from '@/lib/shareUrl';
import type { WithoutSecrets } from '@/lib/secrets';

interface StoredToolState<T> {
  state: T;
  updatedAt: number;
}

function cloneState<T>(state: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(state);
  }
  return JSON.parse(JSON.stringify(state)) as T;
}

type OpenedLocation = Pick<Location, 'hash' | 'state'>;

/**
 * State sent by another tool, or null if there is none for this tool.
 * Shared links are decoded separately, and an empty object can result from
 * history.replaceState({}).
 */
function readHandoff<T>(locationState: unknown, toolId: string): Partial<T> | null {
  if (
    !locationState ||
    typeof locationState !== 'object' ||
    hasSharedPayload(locationState) ||
    Object.keys(locationState).length === 0
  ) {
    return null;
  }
  const { tool, ...state } = locationState as { tool?: string };
  // Without a tool field, assume it's direct state data
  return !('tool' in locationState) || tool === toolId
    ? (state as Partial<T>)
    : null;
}

/**
 * Whether a tool can work with a stored value. Only texts, lists and objects
 * are compared: calling a method on another type would crash the tool.
 */
function fitsDefault(value: unknown, fallback: unknown): boolean {
  if (Array.isArray(fallback)) {
    return (
      Array.isArray(value) &&
      (!isRecord(fallback[0]) || value.every((item) => isRecord(item)))
    );
  }
  if (isRecord(fallback)) return isRecord(value);
  return typeof fallback !== 'string' || typeof value === 'string';
}

/** Null if there is no usable state; damaged fields are left out */
function readStoredState<T extends object>(
  toolId: string,
  defaultState: T
): Partial<T> | null {
  return safeLocalStorage.readJson(buildToolStateKey(toolId), (data) => {
    if (!isRecord(data) || !isRecord(data.state)) return null;
    return Object.fromEntries(
      Object.entries(data.state).filter(([name, value]) =>
        fitsDefault(value, defaultState[name as keyof T])
      )
    ) as Partial<T>;
  });
}

function hasSameContent(a: OpenedLocation, b: OpenedLocation): boolean {
  return (
    a.hash === b.hash && JSON.stringify(a.state) === JSON.stringify(b.state)
  );
}

function getInitialState<T extends object>(
  toolId: string,
  defaultState: T,
  location: OpenedLocation
): T {
  if (typeof window === 'undefined') {
    return cloneState(defaultState);
  }

  // Priority: state from another tool > shared link > saved state.
  // A broken link is reported by the effect in useToolState.
  const payload = readSharePayload(location);
  return {
    ...cloneState(defaultState),
    ...(readHandoff<T>(location.state, toolId) ??
      (payload ? decodeSharePayload<Partial<T>>(payload, toolId) : null) ??
      readStoredState(toolId, defaultState)),
  };
}

export function useToolState<T extends object>(
  toolId: string,
  defaultState: T,
  options?: {
    /**
     * Filter function to select only necessary fields for sharing.
     * This helps reduce URL length by excluding UI-only state or large computed values.
     */
    shareStateFilter?: (state: T) => Partial<T>;
    /**
     * Returns what to keep for the next visit, for example without a very large input:
     * the state is written on every change. Define it outside of the component.
     */
    storedStateFilter?: (state: T) => Partial<T>;
    /**
     * Takes secrets out of the shared part of the state. If there are any, the user
     * chooses in the share dialog whether the link contains them.
     */
    removeSecrets?: (shared: Partial<T>) => WithoutSecrets<Partial<T>>;
  }
) {
  const { t } = useI18n();
  const storedStateFilter = options?.storedStateFilter;
  const location = useLocation();
  const [state, setState] = useState<T>(() =>
    getInitialState(toolId, defaultState, location)
  );

  const handledLocationRef = useRef<Location | null>(null);
  const isEditedRef = useRef(false);

  // Open what a later navigation brings; getInitialState covers the first one
  useEffect(() => {
    const previous = handledLocationRef.current;
    if (previous === location) return;
    handledLocationRef.current = location;

    const open = (opened: Partial<T>) => {
      isEditedRef.current = false;
      setState({ ...cloneState(defaultState), ...opened });
    };
    // Only the language differs between two addresses of the same tool. The
    // user may have edited the content since, so it must not be loaded again.
    const isOpen =
      !previous ||
      (previous.pathname !== location.pathname &&
        hasSameContent(previous, location));

    const handoff = readHandoff<T>(location.state, toolId);
    if (handoff) {
      if (!isOpen) open(handoff);
      // Do not load it again when the page is reloaded
      window.history.replaceState({}, '', location.pathname + location.search);
      return;
    }

    const payload = readSharePayload(location);
    if (payload) {
      if (previous && isOpen) return;
      const shared = decodeSharePayload<Partial<T>>(payload, toolId);
      if (!shared) {
        toast.error(t('common.sharedUrlInvalid'), { id: 'shared-url-invalid' });
      } else if (!isOpen) {
        open(shared);
      }
      return;
    }

    // Leaving a shared link brings back the saved state
    if (previous && readSharePayload(previous) && !isEditedRef.current) {
      const saved = readStoredState(toolId, defaultState);
      if (saved) open(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location, toolId]);

  const setAndPersist = useCallback(
    (updater: T | ((prev: T) => T)) => {
      trackToolUse(toolId);
      isEditedRef.current = true;
      setState((prev) => {
        const next =
          typeof updater === 'function'
            ? (updater as (prev: T) => T)(prev)
            : updater;
        safeLocalStorage.write(
          buildToolStateKey(toolId),
          JSON.stringify({
            state: storedStateFilter ? storedStateFilter(next) : next,
            updatedAt: Date.now(),
          } satisfies StoredToolState<Partial<T>>)
        );
        return next;
      });
    },
    [toolId, storedStateFilter]
  );

  const resetState = useCallback(() => {
    const base = cloneState(defaultState);
    setAndPersist(base);
  }, [defaultState, setAndPersist]);

  /** The shared part of the state, with and without its secrets */
  const readSharedState = useCallback(() => {
    const shared: Partial<T> = options?.shareStateFilter
      ? options.shareStateFilter(state)
      : state;
    const { state: safe, secrets } = options?.removeSecrets?.(shared) ?? {
      state: shared,
      secrets: [],
    };
    return { shared, safe: secrets.length > 0 ? safe : shared, secrets };
  }, [state, options]);

  // Generate share URL without copying/sharing. Secrets are only in it on request.
  const generateShareUrl = useCallback((includeSecrets = false) => {
    const { shared, safe } = readSharedState();
    const hash = buildShareHash({
      v: 1,
      tool: toolId,
      state: includeSecrets ? shared : safe,
    });
    return `${window.location.origin}${location.pathname}${hash}`;
  }, [location.pathname, toolId, readSharedState]);

  // Copy share link to clipboard (PC)
  const copyShareLink = useCallback(async (includeSecrets = false) => {
    try {
      const shareUrl = generateShareUrl(includeSecrets);
      await writeToClipboard(shareUrl);
      toast.success(t('common.shareLinkCopied'));
      return shareUrl;
    } catch (error) {
      console.error(error);
      toast.error(t('common.unableToCopyShareLink'));
      return null;
    }
  }, [generateShareUrl, t]);

  // Share via Web Share API (mobile)
  const shareViaWebShare = useCallback(async (includeSecrets = false) => {
    try {
      const shareUrl = generateShareUrl(includeSecrets);
      const tool = getToolById(toolId);
      const toolTitle = tool?.title || toolId;

      // Format share text with title at top, privacy message, then URL at the end
      // Include URL in text instead of separate 'url' parameter to control the order
      const shareTitle = `🔗 ${toolTitle} - tools.yowu.dev`;
      const shareText = `${shareTitle}\n\nAll processing happens in your browser - your data stays private. 🛡️\n\n${shareUrl}`;

      if (navigator.share && typeof navigator.share === 'function') {
        await navigator.share({
          title: shareTitle,
          text: shareText,
        });
        toast.success(t('common.sharedSuccessfully'));
        return shareUrl;
      } else {
        // Fallback to clipboard if Web Share API not available
        await writeToClipboard(shareUrl);
        toast.success(t('common.shareLinkCopied'));
        return shareUrl;
      }
    } catch (error) {
      // User cancelled or share failed
      if ((error as Error).name === 'AbortError') {
        return null;
      }
      console.error(error);
      toast.error(t('common.unableToShare'));
      return null;
    }
  }, [generateShareUrl, toolId, t]);

  // Get share state info (for ShareModal)
  const getShareStateInfo = useCallback(() => {
    const { shared, safe, secrets } = readSharedState();

    const includedFields = Object.keys(shared);
    const excludedFields = options?.shareStateFilter
      ? Object.keys(state).filter((key) => !(key in shared))
      : [];

    // Calculate share URL length
    const measure = (stateToShare: Partial<T>) => {
      const { length, isMinimum } = measureShareHash(
        { v: 1, tool: toolId, state: stateToShare },
        MAX_SHARE_URL_LENGTH
      );
      const urlLength =
        window.location.origin.length + location.pathname.length + length;
      return {
        urlLength,
        isUrlLengthMinimum: isMinimum || undefined,
        isUrlTooLong: urlLength > MAX_SHARE_URL_LENGTH,
      };
    };

    return {
      includedFields,
      excludedFields,
      stateToShare: safe,
      ...measure(safe),
      maxUrlLength: MAX_SHARE_URL_LENGTH,
      ...(secrets.length > 0 && {
        secrets,
        isTooLongWithSecrets: measure(shared).isUrlTooLong,
      }),
    };
  }, [state, options, toolId, location.pathname, readSharedState]);

  const applyState = useCallback(
    (partial: Partial<T>) => {
      setAndPersist((prev) => ({ ...prev, ...partial }));
    },
    [setAndPersist]
  );

  return {
    state,
    setState: setAndPersist,
    updateState: applyState,
    resetState,
    generateShareUrl, // Generate share URL without copying/sharing
    copyShareLink, // PC: Copy to clipboard immediately
    shareViaWebShare, // Mobile: Use Web Share API
    getShareStateInfo, // v1.2.0: Get share state info for ShareModal
  } as const;
}
