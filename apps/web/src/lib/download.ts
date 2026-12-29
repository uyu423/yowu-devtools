/** Saves a file through the browser. Text needs its MIME type. */
export function downloadFile(
  content: Blob | string,
  fileName: string,
  mimeType = 'text/plain'
) {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  // Firefox ignores a click on a link outside of the document
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
