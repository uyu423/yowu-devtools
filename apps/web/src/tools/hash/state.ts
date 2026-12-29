import type { DigestEncoding, HashAlgorithm } from '@/lib/hash';

export type KeyEncoding = 'raw' | 'hex' | 'base64';

/** Up to v1.17 the state had more fields, which stored data and links still contain */
export interface HashToolState {
  mode: 'hash' | 'hmac';
  text: string;
  algorithm: HashAlgorithm;
  outputEncoding: DigestEncoding;
  /** Not stored by default, see `keyField` in useToolState */
  hmacKeyText: string;
  hmacKeyEncoding: KeyEncoding;
  /** The value to compare the HMAC with */
  expectedMac: string;
}

export const DEFAULT_STATE: HashToolState = {
  mode: 'hash',
  text: '',
  algorithm: 'SHA-256',
  outputEncoding: 'hex',
  hmacKeyText: '',
  hmacKeyEncoding: 'raw',
  expectedMac: '',
};

/** A key that has no effect on the result is not a part of the link */
export const shareStateFilter = ({
  mode,
  text,
  algorithm,
  outputEncoding,
  hmacKeyText,
  hmacKeyEncoding,
}: HashToolState): Partial<HashToolState> => ({
  mode,
  text,
  algorithm,
  outputEncoding,
  hmacKeyEncoding,
  ...(mode === 'hmac' && { hmacKeyText }),
});
