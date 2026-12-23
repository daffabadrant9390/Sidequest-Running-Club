import type { mediaPurposeEnum } from '../../database/schema.js';

export type MediaPurpose = (typeof mediaPurposeEnum.enumValues)[number];
export type MediaKind = 'image' | 'video';
export type MediaStorageArea = 'runs' | 'hero' | 'gallery';

const BYTES_PER_MEGABYTE = 1024 * 1024;

const ALLOWED_IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const ALLOWED_VIDEO_CONTENT_TYPES = ['video/mp4', 'video/quicktime'] as const;

export interface MediaUploadRule {
  mediaKind: MediaKind;
  maxSizeInBytes: number;
  allowedContentTypes: readonly string[];
  /** The top folder in the bucket. Runs have a folder per run date, the others one per month. */
  storageArea: MediaStorageArea;
  /** The folder inside a run's folder. Only for the 'runs' area. */
  runSubfolderName?: 'banner' | 'maps';
}

/** File limits from the PRD (section on uploaded content). */
export const MEDIA_UPLOAD_RULES: Record<MediaPurpose, MediaUploadRule> = {
  'weekly-run-banner': {
    mediaKind: 'image',
    maxSizeInBytes: 10 * BYTES_PER_MEGABYTE,
    allowedContentTypes: ALLOWED_IMAGE_CONTENT_TYPES,
    storageArea: 'runs',
    runSubfolderName: 'banner',
  },
  'weekly-run-map': {
    mediaKind: 'image',
    maxSizeInBytes: 10 * BYTES_PER_MEGABYTE,
    allowedContentTypes: ALLOWED_IMAGE_CONTENT_TYPES,
    storageArea: 'runs',
    runSubfolderName: 'maps',
  },
  'hero-slide-image': {
    mediaKind: 'image',
    maxSizeInBytes: 15 * BYTES_PER_MEGABYTE,
    allowedContentTypes: ALLOWED_IMAGE_CONTENT_TYPES,
    storageArea: 'hero',
  },
  'hero-slide-video': {
    mediaKind: 'video',
    maxSizeInBytes: 50 * BYTES_PER_MEGABYTE,
    allowedContentTypes: ALLOWED_VIDEO_CONTENT_TYPES,
    storageArea: 'hero',
  },
  'gallery-photo': {
    mediaKind: 'image',
    maxSizeInBytes: 15 * BYTES_PER_MEGABYTE,
    allowedContentTypes: ALLOWED_IMAGE_CONTENT_TYPES,
    storageArea: 'gallery',
  },
  'gallery-video': {
    mediaKind: 'video',
    maxSizeInBytes: 100 * BYTES_PER_MEGABYTE,
    allowedContentTypes: ALLOWED_VIDEO_CONTENT_TYPES,
    storageArea: 'gallery',
  },
};

const FILE_EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
};

export function getFileExtensionForContentType(contentType: string): string {
  const fileExtension = FILE_EXTENSION_BY_CONTENT_TYPE[contentType];
  if (!fileExtension) {
    throw new Error(`No file extension is known for content type ${contentType}.`);
  }
  return fileExtension;
}
