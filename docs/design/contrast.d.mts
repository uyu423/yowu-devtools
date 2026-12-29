/** Token name -> [light, dark] */
export type TokenValues = Record<string, [light: string, dark: string]>;

/** Rows of the token table in DESIGN_SYSTEM.md */
export const tokens: TokenValues;
export const pairs: [front: string, back: string, minimum: number][];
export function checkPairs(values: TokenValues): string[];
