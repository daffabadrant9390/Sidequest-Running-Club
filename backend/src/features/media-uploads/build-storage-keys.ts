import {
  MEDIA_UPLOAD_RULES,
  getFileExtensionForContentType,
  type MediaPurpose,
} from './media-upload-rules.js';

/**
 * Widths of the smaller copies made of every photo. Together with the full size file they let a
 * phone load a small picture and a large screen a big one.
 */
export const RESPONSIVE_IMAGE_WIDTHS_IN_PIXELS = [480, 960, 1600] as const;

const JAKARTA_TIME_ZONE = 'Asia/Jakarta';

export interface MediaStorageKeys {
  /** Path of the untouched upload in the private bucket. Only photos have one. */
  originalStorageKey: string | null;
  /** Path of the file that visitors load from the public bucket. */
  publicStorageKey: string;
}

/** The year and month in Jakarta, such as 2026-12. */
function getMonthFolderName(uploadedAt: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: JAKARTA_TIME_ZONE })
    .format(uploadedAt)
    .slice(0, 7);
}

/**
 * The folder a file lives in. Both buckets use the same folders, so the private bucket mirrors
 * the public one:
 *   runs/2026-12-27/banner   banners of the run held on that date
 *   runs/2026-12-27/maps     meeting point and route maps of that run
 *   hero/2026-12             hero slides uploaded in that month
 *   gallery/2026-12          gallery photos and videos uploaded in that month
 */
export function buildStorageFolderPath(input: {
  purpose: MediaPurpose;
  /** The date the run is held (YYYY-MM-DD). Needed for run images. */
  runDate?: string | undefined;
  uploadedAt: Date;
}): string {
  const { storageArea, runSubfolderName } = MEDIA_UPLOAD_RULES[input.purpose];

  if (storageArea === 'runs') {
    if (!input.runDate || !runSubfolderName) {
      throw new Error('A run image needs the date of its run to find its folder.');
    }
    return `runs/${input.runDate}/${runSubfolderName}`;
  }
  return `${storageArea}/${getMonthFolderName(input.uploadedAt)}`;
}

/**
 * Paths are built from the generated id, never from the file name the admin typed,
 * so odd characters in a file name can never end up in a path.
 */
export function buildStorageKeys(input: {
  mediaAssetId: string;
  purpose: MediaPurpose;
  contentType: string;
  runDate?: string | undefined;
  uploadedAt: Date;
}): MediaStorageKeys {
  const { mediaKind } = MEDIA_UPLOAD_RULES[input.purpose];
  const folderPath = buildStorageFolderPath(input);
  const uploadedFileExtension = getFileExtensionForContentType(input.contentType);

  if (mediaKind === 'image') {
    return {
      originalStorageKey: `${folderPath}/${input.mediaAssetId}.${uploadedFileExtension}`,
      // Every photo is saved as WebP after processing.
      publicStorageKey: `${folderPath}/${input.mediaAssetId}.webp`,
    };
  }

  return {
    originalStorageKey: null,
    publicStorageKey: `${folderPath}/${input.mediaAssetId}.${uploadedFileExtension}`,
  };
}

/**
 * Path of the smaller copy of a photo, derived from the path of the full size file:
 * gallery/2026-12/abc.webp becomes gallery/2026-12/abc-480w.webp.
 */
export function buildImageVariantStorageKey(
  publicStorageKey: string,
  widthInPixels: number,
): string {
  return publicStorageKey.replace(/\.webp$/, `-${widthInPixels}w.webp`);
}
