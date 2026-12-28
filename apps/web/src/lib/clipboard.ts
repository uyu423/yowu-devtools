import { toast } from 'sonner';

/** Browsers offer no clipboard on pages without HTTPS */
export async function writeToClipboard(text: string): Promise<void> {
  if (!navigator.clipboard) throw new Error('Clipboard is not available');
  await navigator.clipboard.writeText(text);
}

export async function copyToClipboard(
  text: string,
  successMessage = 'Copied to clipboard.',
  errorMessage = 'Unable to copy to clipboard.'
) {
  try {
    await writeToClipboard(text);
    toast.success(successMessage);
  } catch (error) {
    console.error('copy failed', error);
    toast.error(errorMessage);
  }
}
