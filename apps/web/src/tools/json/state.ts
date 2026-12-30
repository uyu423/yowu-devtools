export interface JsonToolState {
  input: string;
  indent: 2 | 4;
  sortKeys: boolean;
  viewMode: 'tree' | 'pretty' | 'minified';
  /** null opens every level: JSON cannot store Infinity */
  expandLevel: number | null;
  search: string;
}

export const DEFAULT_STATE: JsonToolState = {
  input: '',
  indent: 2,
  sortKeys: false,
  viewMode: 'tree',
  expandLevel: 5,
  search: '',
};

/** The search text is only needed by the view */
export const shareStateFilter = ({
  input,
  indent,
  sortKeys,
  viewMode,
  expandLevel,
}: JsonToolState): Partial<JsonToolState> => ({
  input,
  indent,
  sortKeys,
  viewMode,
  expandLevel,
});
