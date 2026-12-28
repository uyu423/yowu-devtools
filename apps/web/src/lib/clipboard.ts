import { toast } from 'sonner';

/** Browsers offer no clipboard on pages without HTTPS */
export async function writeToClipboard(text: string): Promise<void> {
  if (!navigator.clipboard) throw new Error('Clipboard is not available');
  await navigator.clipboard.writeText(text);
}

/**
 * Copies the text and shows one of the two messages.
 * Returns false when copying failed, so that callers do not confirm it themselves.
 */
export async function copyToClipboard(
  text: string,
  successMessage = 'Copied to clipboard.',
  errorMessage = 'Unable to copy to clipboard.'
): Promise<boolean> {
  try {
    await writeToClipboard(text);
    toast.success(successMessage);
    return true;
  } catch (error) {
    console.error('copy failed', error);
    toast.error(errorMessage);
    return false;
  }
}
