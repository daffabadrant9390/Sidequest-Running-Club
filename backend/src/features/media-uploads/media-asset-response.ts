import type { MediaAssetRow } from '../../database/schema.js';
import {
  RESPONSIVE_IMAGE_WIDTHS_IN_PIXELS,
  buildImageVariantStorageKey,
} from './build-storage-keys.js';
import { MEDIA_UPLOAD_RULES, type MediaKind, type MediaPurpose } from './media-upload-rules.js';

/** What the API returns for one image or video. */
export interface MediaAssetResponse {
  id: string;
  purpose: MediaPurpose;
  mediaKind: MediaKind;
  status: MediaAssetRow['status'];
  originalFileName: string;
  /** Address visitors load from Cloudflare R2. Empty until the upload is finished. */
  publicUrl: string | null;
  widthInPixels: number | null;
  heightInPixels: number | null;
  /** Smaller copies of a photo, for phones and small screens. Empty for videos. */
  smallerVersions: { widthInPixels: number; url: string }[];
  createdAt: string;
}

export function buildPublicMediaUrl(publicMediaBaseUrl: string, storageKey: string): string {
  return `${publicMediaBaseUrl.replace(/\/+$/, '')}/${storageKey}`;
}

export function toMediaAssetResponse(
  mediaAssetRow: MediaAssetRow,
  publicMediaBaseUrl: string,
): MediaAssetResponse {
  const publicStorageKey = mediaAssetRow.status === 'ready' ? mediaAssetRow.publicStorageKey : null;

  const fullWidthInPixels = mediaAssetRow.widthInPixels;
  const smallerVersions =
    publicStorageKey &&
    fullWidthInPixels !== null &&
    MEDIA_UPLOAD_RULES[mediaAssetRow.purpose].mediaKind === 'image'
      ? RESPONSIVE_IMAGE_WIDTHS_IN_PIXELS.filter(
          (variantWidth) => variantWidth < fullWidthInPixels,
        ).map((variantWidth) => ({
          widthInPixels: variantWidth,
          url: buildPublicMediaUrl(
            publicMediaBaseUrl,
            buildImageVariantStorageKey(publicStorageKey, variantWidth),
          ),
        }))
      : [];

  return {
    id: mediaAssetRow.id,
    purpose: mediaAssetRow.purpose,
    mediaKind: MEDIA_UPLOAD_RULES[mediaAssetRow.purpose].mediaKind,
    status: mediaAssetRow.status,
    originalFileName: mediaAssetRow.originalFileName,
    publicUrl: publicStorageKey ? buildPublicMediaUrl(publicMediaBaseUrl, publicStorageKey) : null,
    widthInPixels: mediaAssetRow.widthInPixels,
    heightInPixels: mediaAssetRow.heightInPixels,
    smallerVersions,
    createdAt: mediaAssetRow.createdAt.toISOString(),
  };
}
