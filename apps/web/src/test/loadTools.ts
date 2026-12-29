import { toolLoader } from '@/lib/toolLoader';
import { tools } from '@/tools';

// Import this file in a test that opens tools through <App />: it loads all of
// them, so that a tool is there as soon as it is opened
await Promise.all(tools.map(({ id }) => toolLoader.load(id)));

/** Metadata of a tool, by what its file exports */
export const definitionOf = (tool: object) =>
  tools.find(({ id }) => toolLoader.get(id) === tool)!;
