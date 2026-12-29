/** A name for the settings of a studio, as stored and exported */
export interface PipelinePreset<Settings> {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  settings: Settings;
}

export type PipelinePresetContent<Settings> = Omit<
  PipelinePreset<Settings>,
  'id'
>;

/** The part of the state, or of older settings, that a preset contains */
export const pickSettings = <State extends object, Key extends keyof State>(
  state: State,
  keys: readonly Key[]
) =>
  Object.fromEntries(keys.map((key) => [key, state[key]])) as Pick<State, Key>;

const toDescription = (text: unknown) =>
  text ? String(text).trim() || undefined : undefined;

export const createPipelinePreset = <Settings>(
  name: string,
  description: string,
  settings: Settings
): PipelinePresetContent<Settings> => ({
  name: name.trim(),
  description: toDescription(description),
  createdAt: Date.now(),
  settings,
});

/** Reads a preset that has a name and settings which `readSettings` accepts */
export function readPipelinePreset<Settings>(
  entry: Record<string, unknown>,
  readSettings: (settings: unknown) => Settings | null
): PipelinePresetContent<Settings> | null {
  const settings = readSettings(entry.settings);
  if (typeof entry.name !== 'string' || !settings) return null;
  return {
    name: entry.name.trim(),
    description: toDescription(entry.description),
    createdAt:
      typeof entry.createdAt === 'number' ? entry.createdAt : Date.now(),
    settings,
  };
}
