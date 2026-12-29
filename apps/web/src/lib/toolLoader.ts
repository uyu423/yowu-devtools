import { getToolById } from '@/tools';
import { createChunkLoader } from './chunkLoader';

/** The tools themselves, by id */
export const toolLoader = createChunkLoader('tool', (id) =>
  getToolById(id)!.load()
);

/** For a link to a tool: loads the tool when the link is about to be used */
export const preloadOnIntent = (toolId: string) => {
  const preload = () => toolLoader.preload(toolId);
  return { onPointerEnter: preload, onFocus: preload };
};
