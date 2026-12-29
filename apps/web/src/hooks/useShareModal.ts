import { useState, useCallback, useMemo } from 'react';
import type { Secret } from '@/lib/secrets';
import { isMobileDevice } from '@/lib/utils';

interface ShareStateInfo {
  includedFields: string[];
  excludedFields: string[];
  urlLength: number;
  /** The link is even longer than urlLength */
  isUrlLengthMinimum?: boolean;
  maxUrlLength: number;
  isUrlTooLong: boolean;
  /** Names of the secrets that were found. The length above is without them. */
  secrets?: Secret[];
  isTooLongWithSecrets?: boolean;
}

const NOT_SHARED: ShareStateInfo = {
  includedFields: [],
  excludedFields: [],
  urlLength: 0,
  maxUrlLength: 0,
  isUrlTooLong: false,
};

interface UseShareModalOptions {
  /**
   * Function to copy share link to clipboard
   */
  copyShareLink: (includeSecrets?: boolean) => Promise<string | null>;
  /**
   * Function to share via Web Share API
   */
  shareViaWebShare: (includeSecrets?: boolean) => Promise<string | null>;
  /**
   * Function to get share state info (fields, URL length, etc.)
   */
  getShareStateInfo: () => ShareStateInfo;
  /**
   * Tool name to display in the modal
   */
  toolName: string;
  /**
   * Whether the tool contains sensitive data (shows warning in ShareModal)
   */
  isSensitive?: boolean;
}

/**
 * Hook to manage ShareModal state and props.
 * Provides all the props needed for ShareModal component.
 *
 * @example
 * ```tsx
 * const { state, copyShareLink, shareViaWebShare, getShareStateInfo } = useToolState('json', DEFAULT_STATE);
 * const { handleShare, shareModalProps } = useShareModal({
 *   copyShareLink,
 *   shareViaWebShare,
 *   getShareStateInfo,
 *   toolName: t('tool.json.title'),
 * });
 *
 * return (
 *   <>
 *     <ToolHeader onShare={handleShare} />
 *     <ShareModal {...shareModalProps} />
 *   </>
 * );
 * ```
 */
export function useShareModal(options: UseShareModalOptions) {
  const {
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName,
    isSensitive,
  } = options;

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const isMobile = useMemo(() => isMobileDevice(), []);

  const handleShare = useCallback(() => {
    setIsShareModalOpen(true);
  }, []);

  const handleShareModalClose = useCallback(() => {
    setIsShareModalOpen(false);
  }, []);

  const handleShareModalConfirm = useCallback(async (includeSecrets = false) => {
    setIsShareModalOpen(false);
    if (isMobile) {
      // Mobile: Use Web Share API
      await shareViaWebShare(includeSecrets);
    } else {
      // PC: Copy to clipboard
      await copyShareLink(includeSecrets);
    }
  }, [isMobile, shareViaWebShare, copyShareLink]);

  // Compresses the whole state: only while the modal shows it, not on every change
  const shareInfo = useMemo(
    () => (isShareModalOpen ? getShareStateInfo() : NOT_SHARED),
    [isShareModalOpen, getShareStateInfo]
  );

  // ShareModal props object for easy spreading
  const shareModalProps = useMemo(
    () => ({
      isOpen: isShareModalOpen,
      onClose: handleShareModalClose,
      onConfirm: handleShareModalConfirm,
      includedFields: shareInfo.includedFields,
      excludedFields: shareInfo.excludedFields,
      toolName,
      isSensitive,
      isMobile,
      // URL length info
      urlLength: shareInfo.urlLength,
      isUrlLengthMinimum: shareInfo.isUrlLengthMinimum,
      maxUrlLength: shareInfo.maxUrlLength,
      isUrlTooLong: shareInfo.isUrlTooLong,
      secrets: shareInfo.secrets,
      isTooLongWithSecrets: shareInfo.isTooLongWithSecrets,
    }),
    [
      isShareModalOpen,
      handleShareModalClose,
      handleShareModalConfirm,
      shareInfo.includedFields,
      shareInfo.excludedFields,
      shareInfo.urlLength,
      shareInfo.isUrlLengthMinimum,
      shareInfo.maxUrlLength,
      shareInfo.isUrlTooLong,
      shareInfo.secrets,
      shareInfo.isTooLongWithSecrets,
      toolName,
      isSensitive,
      isMobile,
    ]
  );

  return {
    /** Whether the share modal is open */
    isShareModalOpen,
    /** Function to set the share modal open state */
    setIsShareModalOpen,
    /** Function to open the share modal (use as onShare handler) */
    handleShare,
    /** Props to spread to ShareModal component */
    shareModalProps,
    /** Whether the device is mobile */
    isMobile,
  } as const;
}

