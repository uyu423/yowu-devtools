import type { VideoInfo } from './types';

/** Size and length of a video. Rejects if the browser cannot play it. */
export const readVideo = (url: string) =>
  new Promise<VideoInfo>((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () =>
      resolve({
        width: video.videoWidth,
        height: video.videoHeight,
        duration: video.duration,
      });
    video.onerror = () => reject(new Error('The video cannot be played'));
    video.src = url;
  });
