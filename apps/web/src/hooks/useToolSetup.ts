import { useToolState, type ToolStateOptions } from './useToolState';
import { useI18n } from './useI18nHooks';
import { useShareModal } from './useShareModal';

/** Define functions outside of the component */
interface UseToolSetupOptions<T extends object> extends ToolStateOptions<T> {
  /**
   * Whether the tool contains sensitive data (shows warning in ShareModal)
   */
  isSensitive?: boolean;
}

/**
 * Combined hook for common tool setup patterns.
 * Reduces boilerplate code in tool components by combining:
 * - useI18n for translations
 * - useToolState for state management
 * - ShareModal state management
 * - Mobile device detection
 *
 * @param toolId - Unique tool identifier (e.g., 'json', 'url', 'base64')
 * @param i18nKey - i18n key for the tool (e.g., 'json', 'url', 'base64')
 * @param defaultState - Default state object for the tool
 * @param options - Optional configuration for share filtering and sensitivity
 *
 * @example
 * ```tsx
 * const {
 *   state,
 *   updateState,
 *   resetState,
 *   t,
 *   handleShare,
 *   shareModalProps,
 *   isMobile,
 * } = useToolSetup('json', 'json', DEFAULT_STATE, {
 *   shareStateFilter: ({ input, indent }) => ({ input, indent }),
 * });
 * ```
 */
export function useToolSetup<T extends object>(
  toolId: string,
  i18nKey: string,
  defaultState: T,
  options?: UseToolSetupOptions<T>
) {
  const { t } = useI18n();

  const {
    state,
    setState,
    updateState,
    resetState,
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    generateShareUrl,
    keyMemory,
  } = useToolState<T>(toolId, defaultState, options);

  const { handleShare, shareModalProps, isMobile } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t(`tool.${i18nKey}.title`),
    isSensitive: options?.isSensitive,
  });

  return {
    // State management
    state,
    setState,
    updateState,
    resetState,
    // i18n
    t,
    // Share functionality
    handleShare,
    shareModalProps,
    copyShareLink,
    shareViaWebShare,
    generateShareUrl,
    getShareStateInfo,
    keyMemory,
    // Device detection
    isMobile,
  } as const;
}

