export const base64ToBytes = (base64: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

export const bytesToBase64 = (bytes: Uint8Array): string => {
  // In parts: a function accepts only a limited number of arguments
  const partSize = 0x8000;
  let binary = '';
  for (let start = 0; start < bytes.length; start += partSize) {
    binary += String.fromCharCode(...bytes.subarray(start, start + partSize));
  }
  return btoa(binary);
};
