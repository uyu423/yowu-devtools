import { vi } from 'vitest';

/*
 * FFmpeg without its engine of 30 MB. A test that needs it has:
 *
 * vi.mock('@ffmpeg/ffmpeg', () => import('@/test/fakeFFmpeg'));
 * vi.mock('@ffmpeg/util', () => import('@/test/fakeFFmpeg'));
 * beforeEach(fakeFFmpeg.reset);
 */

type LogHandler = (event: { message: string }) => void;

const calls = {
  load: vi.fn(),
  exec: vi.fn(),
  writeFile: vi.fn(),
  readFile: vi.fn(),
  deleteFile: vi.fn(),
  terminate: vi.fn(),
  toBlobURL: vi.fn(),
};
const logHandlers: LogHandler[] = [];

export class FFmpeg {
  load = calls.load;
  exec = calls.exec;
  writeFile = calls.writeFile;
  readFile = calls.readFile;
  deleteFile = calls.deleteFile;
  terminate = calls.terminate;
  on(event: string, handler: LogHandler) {
    if (event === 'log') logHandlers.push(handler);
  }
}
export const toBlobURL = calls.toBlobURL;

export const fakeFFmpeg = {
  ...calls,
  logHandlers,
  /** Every command succeeds and creates a file of 3 bytes. */
  reset: () => {
    logHandlers.length = 0;
    Object.values(calls).forEach((fn) => fn.mockReset());
    calls.exec.mockResolvedValue(0);
    calls.readFile.mockResolvedValue(new Uint8Array([1, 2, 3]));
    calls.deleteFile.mockResolvedValue(true);
    calls.toBlobURL.mockImplementation(async (url: string) => `blob:${url}`);
  },
  log: (message: string) =>
    logHandlers.forEach((handler) => handler({ message })),
  /** The last command. None of its arguments contains a space. */
  command: () => (calls.exec.mock.lastCall![0] as string[]).join(' '),
  /** Commands run until the returned function is called or they are cancelled. */
  hold: () => {
    let finish!: (exitCode: number) => void;
    calls.exec.mockImplementation(
      (_args, _timeout, { signal }: { signal: AbortSignal }) =>
        new Promise((resolve, reject) => {
          finish = resolve;
          signal.addEventListener('abort', () =>
            reject(new Error('terminated'))
          );
        })
    );
    return (exitCode = 0) => finish(exitCode);
  },
};

/** A video that the engine can read, which jsdom does not allow */
export const createVideoFile = (
  name = 'clip.mp4',
  type = 'video/mp4',
  size?: number
) => {
  const file = new File(['data'], name, { type });
  file.arrayBuffer = async () => new Uint8Array([7, 8]).buffer;
  if (size) Object.defineProperty(file, 'size', { value: size });
  return file;
};
