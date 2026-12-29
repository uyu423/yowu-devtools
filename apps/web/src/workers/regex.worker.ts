import { findFeatures, type FeatureGroup } from '@/tools/regex/features';
import {
  getSupportedFlags,
  search,
  type SearchOutcome,
  type SearchRequest,
} from '@/tools/regex/search';

export type RegexWorkerMessage =
  /** The time limit of a search starts after this, not while the file is loading */
  | { type: 'ready'; flags: string }
  /** Sent before the search, which may never end */
  | { type: 'features'; features: FeatureGroup[] }
  | { type: 'outcome'; outcome: SearchOutcome };

const post = (message: RegexWorkerMessage) => self.postMessage(message);
const supportedFlags = getSupportedFlags();

self.onmessage = ({ data }: MessageEvent<SearchRequest>) => {
  post({ type: 'features', features: findFeatures(data.pattern, data.flags) });
  post({ type: 'outcome', outcome: search(data, supportedFlags) });
};

post({ type: 'ready', flags: supportedFlags });
