// JWT 공통 유틸리티 함수

// Base64URL 디코딩 함수
export function base64UrlDecode(str: string): string {
  // Base64URL을 일반 Base64로 변환
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  
  // 패딩 추가
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }

  // Base64 디코딩
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const decoder = new TextDecoder();
  return decoder.decode(bytes);
}

// Base64URL 인코딩 함수
export function base64UrlEncode(str: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(str);
  // Uint8Array를 Base64로 직접 변환 (더 안전하고 효율적)
  const binary = Array.from(bytes, byte => String.fromCharCode(byte)).join('');
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Base64URL을 바이트 배열로 디코딩하는 함수
export function base64UrlDecodeToBytes(str: string): Uint8Array {
  // Base64URL을 일반 Base64로 변환
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  
  // 패딩 추가
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }

  // Base64 디코딩하여 바이트 배열로 변환
  const binary = atob(base64);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

const HASHES: Record<string, string> = {
  256: 'SHA-256',
  384: 'SHA-384',
  512: 'SHA-512',
};
const CURVES: Record<string, { namedCurve: string; size: number }> = {
  256: { namedCurve: 'P-256', size: 32 },
  384: { namedCurve: 'P-384', size: 48 },
  512: { namedCurve: 'P-521', size: 66 },
};

/** Reads an SPKI public key in PEM format; the BEGIN/END lines are optional */
function decodePublicKey(key: string): Uint8Array<ArrayBuffer> {
  const base64 = key.replace(/-----(BEGIN|END) PUBLIC KEY-----/g, '');
  return Uint8Array.from(atob(base64.replace(/\s/g, '')), (c) =>
    c.charCodeAt(0)
  );
}

// JWT 서명 검증 함수 (RFC 7518 section 3)
export async function verifyJwtSignature(
  token: string,
  key: string,
  algorithm: string
): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid JWT format');
  }

  const [headerRaw, payloadRaw, signatureRaw] = parts;
  const encoder = new TextEncoder();
  const message = new Uint8Array(encoder.encode(`${headerRaw}.${payloadRaw}`));
  const signature = new Uint8Array(base64UrlDecodeToBytes(signatureRaw));

  const [, family, bits] = /^(HS|RS|PS|ES)(256|384|512)$/.exec(algorithm) ?? [];
  const hash = HASHES[bits];

  switch (family) {
    case 'HS': {
      const cryptoKey = await crypto.subtle.importKey(
        'raw',
        new Uint8Array(encoder.encode(key)),
        { name: 'HMAC', hash },
        false,
        ['verify']
      );
      return crypto.subtle.verify('HMAC', cryptoKey, signature, message);
    }

    case 'RS':
    case 'PS': {
      const name = family === 'RS' ? 'RSASSA-PKCS1-v1_5' : 'RSA-PSS';
      const cryptoKey = await crypto.subtle.importKey(
        'spki',
        decodePublicKey(key),
        { name, hash },
        false,
        ['verify']
      );
      // The PSS salt is as long as the hash; RS* ignores the parameter
      return crypto.subtle.verify(
        { name, saltLength: Number(bits) / 8 },
        cryptoKey,
        signature,
        message
      );
    }

    case 'ES': {
      const { namedCurve, size } = CURVES[bits];
      const cryptoKey = await crypto.subtle.importKey(
        'spki',
        decodePublicKey(key),
        { name: 'ECDSA', namedCurve },
        false,
        ['verify']
      );
      // JWT and Web Crypto both use r and s side by side, not DER
      if (signature.length !== size * 2) {
        throw new Error(
          `Invalid signature length for ${algorithm}. Expected ${size * 2} bytes.`
        );
      }
      return crypto.subtle.verify(
        { name: 'ECDSA', hash },
        cryptoKey,
        signature,
        message
      );
    }

    default:
      throw new Error(
        `Unsupported algorithm: ${algorithm}. Supported: HS256/HS384/HS512, RS256/RS384/RS512, PS256/PS384/PS512, ES256/ES384/ES512`
      );
  }
}
