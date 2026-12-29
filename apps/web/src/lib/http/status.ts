import { getReasonPhrase } from 'http-status-codes';
import type { Tone } from '@/components/ui/Badge';

/** Colour of a status. Always show the number with it. */
export const getStatusTone = (status: number): Tone => {
  if (status >= 500) return 'danger';
  if (status >= 400) return 'warning';
  if (status >= 300) return 'info';
  return status >= 200 ? 'success' : 'neutral';
};

/** For example "404 Not Found". HTTP/2 has no text, so the standard one is added. */
export const formatStatus = (status: number, statusText = ''): string => {
  let text = statusText.trim();
  if (!text) {
    try {
      text = getReasonPhrase(status);
    } catch {
      // Not a standard status
    }
  }
  return `${status} ${text}`.trim();
};
