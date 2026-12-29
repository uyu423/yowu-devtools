/** Whether the JSON Viewer can show the value as a tree: an object or an array */
export function isJsonDocument(value: string): boolean {
  if (!/^\s*[{[]/.test(value)) return false;
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}
