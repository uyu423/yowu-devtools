import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { downloadFile } from '@/lib/download';
import { cancelFFmpeg } from '../processing/ffmpeg';
import type {
  OnVideoProgress,
  VideoProgress,
  VideoResult,
} from '../processing/types';

export interface VideoJob {
  kind: 'export' | 'thumbnail';
  progress: VideoProgress;
}

/** The one conversion that runs at a time, and the download of its result */
export function useVideoJob() {
  const [job, setJob] = useState<VideoJob | null>(null);
  /** Number of the last job: an earlier one must not change its state */
  const lastId = useRef(0);

  const run = async (
    kind: VideoJob['kind'],
    convert: (onProgress: OnVideoProgress) => Promise<VideoResult>,
    fileName: string
  ): Promise<VideoResult> => {
    const id = ++lastId.current;
    setJob({ kind, progress: { stage: 'loading-engine', progress: 0 } });
    const result = await convert((progress) => {
      if (lastId.current === id) setJob({ kind, progress });
    });
    if (lastId.current !== id) {
      return { success: false, code: 'cancelled', detail: '' };
    }
    // At once: some browsers ask before they leave the page also for a download,
    // which must not happen when the work is done
    flushSync(() => setJob(null));
    if (result.success) downloadFile(result.blob, fileName);
    return result;
  };

  const cancel = () => {
    lastId.current += 1;
    cancelFFmpeg();
    setJob(null);
  };

  return { job, run, cancel };
}
