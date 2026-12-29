import { useEffect, useState } from 'react';
import { verifyJwtSignature } from '@/lib/jwtUtils';

interface Check {
  isVerified: boolean;
  /** Why the signature could not be checked at all */
  error?: string;
}

/** Checks the signature of a decoded token. Null while there is no result for the input. */
export function useSignatureCheck(
  /** Null if there is nothing to check */
  token: string | null,
  key: string,
  algorithm: string
): Check | null {
  const [last, setLast] = useState<{
    token: string;
    key: string;
    check: Check;
  } | null>(null);

  useEffect(() => {
    if (token === null || !key) return;

    let isCurrent = true;
    // A late result must not replace the one for the current token and key
    const finish = (check: Check) => {
      if (isCurrent) setLast({ token, key, check });
    };
    verifyJwtSignature(token.trim(), key, algorithm).then(
      (isVerified) => finish({ isVerified }),
      (error: Error) => finish({ isVerified: false, error: error.message })
    );
    return () => {
      isCurrent = false;
    };
  }, [token, key, algorithm]);

  // A result is only shown for the token and key it was made with
  return last?.token === token && last.key === key ? last.check : null;
}
