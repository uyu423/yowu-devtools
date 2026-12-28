import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { copyToClipboard } from './clipboard';

const writeText = vi.fn();

describe('copyToClipboard', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.spyOn(toast, 'success').mockReturnValue(1);
    vi.spyOn(toast, 'error').mockReturnValue(1);
  });
  afterEach(() => void writeText.mockReset());

  it('copies the text and confirms it', async () => {
    writeText.mockResolvedValue(undefined);
    await copyToClipboard('a\nb', 'done');
    expect(writeText).toHaveBeenCalledExactlyOnceWith('a\nb');
    expect(toast.success).toHaveBeenCalledExactlyOnceWith('done');
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('reports a missing clipboard, as on pages without HTTPS', async () => {
    vi.stubGlobal('navigator', {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await copyToClipboard('a', 'done', 'failed');
    expect(toast.error).toHaveBeenCalledExactlyOnceWith('failed');
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('reports a refused copy and does not throw', async () => {
    const refusal = new DOMException('denied', 'NotAllowedError');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    writeText.mockRejectedValue(refusal);
    await copyToClipboard('a', 'done', 'failed');
    expect(toast.error).toHaveBeenCalledExactlyOnceWith('failed');
    expect(toast.success).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(expect.any(String), refusal);
  });
});
