/** Saves a file the browser already holds, such as a CSV that was just fetched. */
export function downloadFile(fileBlob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(fileBlob);
  const linkElement = document.createElement("a");
  linkElement.href = objectUrl;
  linkElement.download = fileName;
  document.body.append(linkElement);
  linkElement.click();
  linkElement.remove();
  URL.revokeObjectURL(objectUrl);
}
