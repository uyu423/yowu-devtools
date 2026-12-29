import { MAX_COUNT, type UuidToolState } from './state';

const randomBytes = (length: number): Uint8Array =>
  crypto.getRandomValues(new Uint8Array(length));

/** Sets the version and variant bits (RFC 9562, sections 4.1 and 4.2) */
function formatUuid(bytes: Uint8Array, version: number): string {
  bytes[6] = (version << 4) | (bytes[6] & 0x0f);
  bytes[8] = 0x80 | (bytes[8] & 0x3f);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

/** crypto.randomUUID exists only in secure contexts */
const createUuidV4 = (): string =>
  crypto.randomUUID ? crypto.randomUUID() : formatUuid(randomBytes(16), 4);

/** [time (48 bits)][version (4)][random (12)][variant (2)][random (62)] */
function createUuidV7(): string {
  const bytes = randomBytes(16);
  let timestamp = Date.now();
  for (let i = 5; i >= 0; i--) {
    bytes[i] = timestamp % 256;
    timestamp = Math.floor(timestamp / 256);
  }
  return formatUuid(bytes, 7);
}

const CROCKFORD_BASE32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function toBase32(value: bigint, length: number): string {
  let text = '';
  for (let i = 0; i < length; i++) {
    text = CROCKFORD_BASE32[Number(value & 31n)] + text;
    value >>= 5n;
  }
  return text;
}

/** 10 characters of time (48 bits) and 16 of randomness (80 bits) */
function createUlid(): string {
  const random = randomBytes(10).reduce(
    (value, byte) => (value << 8n) | BigInt(byte),
    0n
  );
  return toBase32(BigInt(Date.now()), 10) + toBase32(random, 16);
}

function createId(type: UuidToolState['type']): string {
  switch (type) {
    case 'uuid-v7':
      return createUuidV7();
    case 'ulid':
      return createUlid();
    default:
      return createUuidV4();
  }
}

export const createIds = ({ type, count, format }: UuidToolState): string[] =>
  // A link bypasses the limit of the form
  Array.from({ length: Math.min(count, MAX_COUNT) }, () => {
    const id = createId(type);
    return format === 'uppercase' ? id.toUpperCase() : id.toLowerCase();
  });
