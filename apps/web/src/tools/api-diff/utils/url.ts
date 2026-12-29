import { createPair, isFilledIn } from '../state';
import type { ApiDiffState, KeyValuePair } from '../types';

/**
 * Path without its query, and the parameters together with the query. The query
 * wins for keys that both have.
 */
export const sanitizePathAndParams = (
  path: string,
  existingParams: KeyValuePair[]
): { sanitizedPath: string; mergedParams: KeyValuePair[] } => {
  const questionMarkIndex = path.indexOf('?');
  if (questionMarkIndex === -1) {
    return { sanitizedPath: path, mergedParams: existingParams };
  }

  // A key may be repeated, so keep every pair
  const pathParams = [...new URLSearchParams(path.slice(questionMarkIndex + 1))];
  const pathKeys = new Set(pathParams.map(([key]) => key));

  // Existing params take over the path values of their key, in order.
  // Those left without a value are dropped, because the path wins.
  const mergedParams: KeyValuePair[] = [];
  existingParams.forEach((param) => {
    if (!param.key || !pathKeys.has(param.key)) {
      mergedParams.push(param);
      return;
    }
    const index = pathParams.findIndex(([key]) => key === param.key);
    if (index !== -1) {
      const [[, value]] = pathParams.splice(index, 1);
      mergedParams.push({ ...param, value });
    }
  });
  mergedParams.push(...pathParams.map(([key, value]) => createPair(key, value)));

  return { sanitizedPath: path.slice(0, questionMarkIndex), mergedParams };
};

/** The request with a query in the path moved to the rows of parameters */
export const moveQueryToParams = (state: ApiDiffState): ApiDiffState => {
  if (!state.path.includes('?')) return state;
  const { sanitizedPath, mergedParams } = sanitizePathAndParams(
    state.path,
    state.params
  );
  const params = mergedParams.filter(isFilledIn);
  return {
    ...state,
    path: sanitizedPath,
    params: params.length > 0 ? params : [createPair()],
  };
};
