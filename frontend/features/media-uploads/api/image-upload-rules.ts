/** The same limits the backend enforces for run banners and maps (see the PRD). */
export const MAX_IMAGE_SIZE_IN_BYTES = 10 * 1024 * 1024;
export const ALLOWED_IMAGE_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Returns a message for the person when the file cannot be used, or null when it is fine. */
export function validateImageFile(file: File): string | null {
  if (!(ALLOWED_IMAGE_CONTENT_TYPES as readonly string[]).includes(file.type)) {
    return "Use a JPG, PNG or WebP image.";
  }
  if (file.size === 0) {
    return "This file is empty. Choose another image.";
  }
  if (file.size > MAX_IMAGE_SIZE_IN_BYTES) {
    return "The image is larger than 10 MB. Choose a smaller one.";
  }
  return null;
}
