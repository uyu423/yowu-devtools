import { useCallback, useEffect, useRef, useState } from 'react';

export interface MediaFile<Info> {
  file: File;
  /** Object URL, valid as long as the file is open */
  url: string;
  info: Info;
}

/**
 * An image or a video that the user has opened. `read` loads it once to find out
 * whether the browser can show it. Until then, the file before it stays open.
 */
export function useMediaFile<Info>(read: (url: string) => Promise<Info>) {
  const [media, setMedia] = useState<MediaFile<Info> | null>(null);
  /** URL that is being read, unless another file or a reset came after it */
  const latestUrl = useRef<string | null>(null);
  const url = media?.url;

  useEffect(() => (url ? () => URL.revokeObjectURL(url) : undefined), [url]);
  useEffect(
    () => () => {
      latestUrl.current = null;
    },
    []
  );

  /** Null if something else was opened meanwhile. Throws if the file is broken. */
  const open = useCallback(
    async (file: File): Promise<Info | null> => {
      const nextUrl = URL.createObjectURL(file);
      latestUrl.current = nextUrl;
      let isOpened = false;
      try {
        const info = await read(nextUrl);
        if (latestUrl.current !== nextUrl) return null;
        setMedia({ file, url: nextUrl, info });
        isOpened = true;
        return info;
      } catch (error) {
        if (latestUrl.current !== nextUrl) return null;
        throw error;
      } finally {
        if (!isOpened) URL.revokeObjectURL(nextUrl);
      }
    },
    [read]
  );

  const close = useCallback(() => {
    latestUrl.current = null;
    setMedia(null);
  }, []);

  return { media, open, close };
}
