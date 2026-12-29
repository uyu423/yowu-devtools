import { removeCurlSecrets } from '@/lib/curl/removeCurlSecrets';
import { removeSecrets } from '@/lib/secrets';

export interface CurlParserState {
  input: string;
  displayOptions: {
    urlDecodeInDisplay: boolean;
    /** Without a control today, but part of existing share links */
    urlEncodeOnExport: boolean;
  };
}

export const DEFAULT_STATE: CurlParserState = {
  input: '',
  displayOptions: {
    urlDecodeInDisplay: true,
    urlEncodeOnExport: false,
  },
};

export const TOOL_OPTIONS = {
  shareStateFilter: ({ input, displayOptions }: CurlParserState) => ({
    input,
    displayOptions,
  }),
  removeSecrets: (shared: Partial<CurlParserState>) =>
    removeSecrets((filter) => ({
      ...shared,
      input: removeCurlSecrets(shared.input ?? '', filter),
    })),
};
