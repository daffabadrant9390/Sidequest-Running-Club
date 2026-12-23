import { randomUUID } from 'node:crypto';

import type { MediaAssetRow } from '../../database/schema.js';
import {
  ApplicationError,
  ConflictError,
  ResourceNotFoundError,
} from '../../errors/application-error.js';
import type { AuthenticatedUser } from '../authentication/authentication-types.js';
import {
  RESPONSIVE_IMAGE_WIDTHS_IN_PIXELS,
  buildImageVariantStorageKey,
  buildStorageKeys,
} from './build-storage-keys.js';
import type { ImageOptimizer } from './image-optimizer.js';
import type { MediaAssetRepository } from './media-asset-repository.js';
import { toMediaAssetResponse, type MediaAssetResponse } from './media-asset-response.js';
import {
  MEDIA_UPLOAD_RULES,
  type MediaPurpose,
  type MediaUploadRule,
} from './media-upload-rules.js';
import type { ObjectStorage } from './object-storage.js';

const UPLOAD_URL_LIFETIME_IN_SECONDS = 300;
const ONE_YEAR_CACHE_CONTROL = 'public, max-age=31536000, immutable';

export interface CreateUploadResult {
  mediaAsset: MediaAssetResponse;
  /** The browser sends the file straight to this address (Cloudflare R2) with an HTTP PUT. */
  upload: {
    url: string;
    method: 'PUT';
    headers: { 'Content-Type': string };
    expiresInSeconds: number;
  };
}

export interface MediaUploadService {
  createUpload(
    input: {
      purpose: MediaPurpose;
      originalFileName: string;
      contentType: string;
      sizeInBytes: number;
      /** The date the run is held (YYYY-MM-DD). Required for run images. */
      runDate?: string | undefined;
    },
    uploadingUser: AuthenticatedUser,
  ): Promise<CreateUploadResult>;
  completeUpload(mediaAssetId: string): Promise<MediaAssetResponse>;
  getMediaAsset(mediaAssetId: string): Promise<MediaAssetResponse>;
  listMediaAssets(input: {
    purpose?: MediaPurpose | undefined;
    page: number;
    pageSize: number;
  }): Promise<{
    mediaAssets: MediaAssetResponse[];
    page: number;
    pageSize: number;
    totalCount: number;
  }>;
  deleteMediaAsset(mediaAssetId: string): Promise<void>;
}

function removeContentTypeParameters(contentType: string): string {
  return (contentType.split(';')[0] ?? '').trim().toLowerCase();
}

function requireStorageKey(storageKey: string | null, description: string): string {
  if (!storageKey) {
    throw new Error(`Media asset has no ${description}.`);
  }
  return storageKey;
}

export function createMediaUploadService(dependencies: {
  mediaAssetRepository: MediaAssetRepository;
  objectStorage: ObjectStorage;
  optimizeImage: ImageOptimizer;
  publicMediaBaseUrl: string;
  generateMediaAssetId?: () => string;
  getCurrentTime?: () => Date;
  /** Names the places that still use a file, such as 'weekly run "Sunday Long Run"'. */
  describeMediaUsages?: (mediaAssetId: string) => Promise<string[]>;
}): MediaUploadService {
  const {
    mediaAssetRepository,
    objectStorage,
    optimizeImage,
    publicMediaBaseUrl,
    generateMediaAssetId = randomUUID,
    getCurrentTime = () => new Date(),
    describeMediaUsages = () => Promise.resolve([]),
  } = dependencies;

  const toResponse = (mediaAssetRow: MediaAssetRow): MediaAssetResponse =>
    toMediaAssetResponse(mediaAssetRow, publicMediaBaseUrl);

  const findMediaAssetOrThrow = async (mediaAssetId: string): Promise<MediaAssetRow> => {
    const foundMediaAsset = await mediaAssetRepository.findMediaAssetById(mediaAssetId);
    if (!foundMediaAsset) {
      throw new ResourceNotFoundError(
        'MEDIA_ASSET_NOT_FOUND',
        'This image or video does not exist.',
      );
    }
    return foundMediaAsset;
  };

  /** Photos are uploaded to the private bucket first. Videos go straight to the public bucket. */
  const getUploadLocation = (mediaAssetRow: MediaAssetRow, rule: MediaUploadRule) =>
    rule.mediaKind === 'image'
      ? {
          bucketKind: 'originals' as const,
          storageKey: requireStorageKey(mediaAssetRow.originalStorageKey, 'original storage key'),
        }
      : {
          bucketKind: 'public' as const,
          storageKey: requireStorageKey(mediaAssetRow.publicStorageKey, 'public storage key'),
        };

  const rejectUpload = async (
    mediaAssetRow: MediaAssetRow,
    rule: MediaUploadRule,
    errorCode: string,
    message: string,
  ): Promise<never> => {
    try {
      await objectStorage.deleteObject(getUploadLocation(mediaAssetRow, rule));
    } finally {
      await mediaAssetRepository.markMediaAssetFailed(mediaAssetRow.id);
    }
    throw new ApplicationError(422, errorCode, message);
  };

  return {
    async createUpload(input, uploadingUser) {
      const rule = MEDIA_UPLOAD_RULES[input.purpose];

      if (!rule.allowedContentTypes.includes(input.contentType)) {
        throw new ApplicationError(
          422,
          'FILE_TYPE_NOT_ALLOWED',
          `This file type is not allowed here. Allowed: ${rule.allowedContentTypes.join(', ')}.`,
        );
      }
      if (input.sizeInBytes > rule.maxSizeInBytes) {
        throw new ApplicationError(
          422,
          'FILE_TOO_LARGE',
          `The file is too large. The maximum is ${rule.maxSizeInBytes / (1024 * 1024)} MB.`,
        );
      }

      if (rule.storageArea === 'runs' && !input.runDate) {
        throw new ApplicationError(
          422,
          'RUN_DATE_REQUIRED',
          'Choose the date of the run before uploading its images.',
        );
      }

      const mediaAssetId = generateMediaAssetId();
      const storageKeys = buildStorageKeys({
        mediaAssetId,
        purpose: input.purpose,
        contentType: input.contentType,
        runDate: input.runDate,
        uploadedAt: getCurrentTime(),
      });

      // The path is saved to Neon before the browser starts uploading to R2.
      const insertedMediaAsset = await mediaAssetRepository.insertPendingMediaAsset({
        id: mediaAssetId,
        purpose: input.purpose,
        originalFileName: input.originalFileName,
        contentType: input.contentType,
        declaredSizeInBytes: input.sizeInBytes,
        originalStorageKey: storageKeys.originalStorageKey,
        publicStorageKey: storageKeys.publicStorageKey,
        uploadedByUserId: uploadingUser.id,
      });

      const uploadUrl = await objectStorage.createUploadUrl({
        ...getUploadLocation(insertedMediaAsset, rule),
        contentType: input.contentType,
        expiresInSeconds: UPLOAD_URL_LIFETIME_IN_SECONDS,
      });

      return {
        mediaAsset: toResponse(insertedMediaAsset),
        upload: {
          url: uploadUrl,
          method: 'PUT',
          headers: { 'Content-Type': input.contentType },
          expiresInSeconds: UPLOAD_URL_LIFETIME_IN_SECONDS,
        },
      };
    },

    async completeUpload(mediaAssetId) {
      const mediaAssetRow = await findMediaAssetOrThrow(mediaAssetId);

      if (mediaAssetRow.status === 'ready') {
        return toResponse(mediaAssetRow);
      }
      if (mediaAssetRow.status === 'failed') {
        throw new ConflictError(
          'MEDIA_UPLOAD_FAILED',
          'This upload failed earlier. Start a new upload.',
        );
      }

      const rule = MEDIA_UPLOAD_RULES[mediaAssetRow.purpose];
      const uploadLocation = getUploadLocation(mediaAssetRow, rule);

      const uploadedObjectDetails = await objectStorage.getObjectDetails(uploadLocation);
      if (!uploadedObjectDetails) {
        throw new ConflictError(
          'UPLOAD_NOT_FOUND_IN_STORAGE',
          'The file has not arrived in storage yet. Upload it first, then try again.',
        );
      }

      // The limits are checked again on the real file, not only on what the browser announced.
      if (uploadedObjectDetails.sizeInBytes > rule.maxSizeInBytes) {
        return rejectUpload(
          mediaAssetRow,
          rule,
          'FILE_TOO_LARGE',
          `The uploaded file is too large. The maximum is ${rule.maxSizeInBytes / (1024 * 1024)} MB.`,
        );
      }
      const uploadedContentType = removeContentTypeParameters(
        uploadedObjectDetails.contentType ?? '',
      );
      if (uploadedContentType !== mediaAssetRow.contentType) {
        return rejectUpload(
          mediaAssetRow,
          rule,
          'FILE_TYPE_NOT_ALLOWED',
          'The uploaded file type does not match what was announced.',
        );
      }

      if (rule.mediaKind === 'video') {
        const readyVideo = await mediaAssetRepository.markMediaAssetReady(mediaAssetRow.id, {
          widthInPixels: null,
          heightInPixels: null,
        });
        return toResponse(readyVideo);
      }

      const originalImageBuffer = await objectStorage.readObject(uploadLocation);
      let optimizedImage;
      try {
        optimizedImage = await optimizeImage(originalImageBuffer);
      } catch {
        return rejectUpload(
          mediaAssetRow,
          rule,
          'IMAGE_PROCESSING_FAILED',
          'The image could not be read. Try another file.',
        );
      }

      await objectStorage.writeObject({
        bucketKind: 'public',
        storageKey: requireStorageKey(mediaAssetRow.publicStorageKey, 'public storage key'),
        body: optimizedImage.imageBuffer,
        contentType: optimizedImage.contentType,
        cacheControl: ONE_YEAR_CACHE_CONTROL,
      });

      const fullSizePublicKey = requireStorageKey(
        mediaAssetRow.publicStorageKey,
        'public storage key',
      );
      for (const imageVariant of optimizedImage.smallerVariants) {
        await objectStorage.writeObject({
          bucketKind: 'public',
          storageKey: buildImageVariantStorageKey(fullSizePublicKey, imageVariant.widthInPixels),
          body: imageVariant.imageBuffer,
          contentType: optimizedImage.contentType,
          cacheControl: ONE_YEAR_CACHE_CONTROL,
        });
      }

      const readyImage = await mediaAssetRepository.markMediaAssetReady(mediaAssetRow.id, {
        widthInPixels: optimizedImage.widthInPixels,
        heightInPixels: optimizedImage.heightInPixels,
      });
      return toResponse(readyImage);
    },

    async getMediaAsset(mediaAssetId) {
      return toResponse(await findMediaAssetOrThrow(mediaAssetId));
    },

    async listMediaAssets({ purpose, page, pageSize }) {
      const { mediaAssets, totalCount } = await mediaAssetRepository.listReadyMediaAssets({
        purpose,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      return { mediaAssets: mediaAssets.map(toResponse), page, pageSize, totalCount };
    },

    async deleteMediaAsset(mediaAssetId) {
      const mediaAssetRow = await findMediaAssetOrThrow(mediaAssetId);

      const mediaUsages = await describeMediaUsages(mediaAssetId);
      if (mediaUsages.length > 0) {
        throw new ConflictError(
          'MEDIA_ASSET_IN_USE',
          `This file is still used by ${mediaUsages.join(', ')}. Remove it there first.`,
        );
      }

      const storageLocationsToDelete = [
        mediaAssetRow.publicStorageKey
          ? { bucketKind: 'public' as const, storageKey: mediaAssetRow.publicStorageKey }
          : null,
        mediaAssetRow.originalStorageKey
          ? { bucketKind: 'originals' as const, storageKey: mediaAssetRow.originalStorageKey }
          : null,
      ];
      for (const storageLocation of storageLocationsToDelete) {
        if (storageLocation) {
          await objectStorage.deleteObject(storageLocation);
        }
      }
      // Deleting a file that does not exist is not an error, so every possible copy is removed.
      if (
        mediaAssetRow.publicStorageKey &&
        MEDIA_UPLOAD_RULES[mediaAssetRow.purpose].mediaKind === 'image'
      ) {
        for (const variantWidth of RESPONSIVE_IMAGE_WIDTHS_IN_PIXELS) {
          await objectStorage.deleteObject({
            bucketKind: 'public',
            storageKey: buildImageVariantStorageKey(mediaAssetRow.publicStorageKey, variantWidth),
          });
        }
      }

      await mediaAssetRepository.deleteMediaAssetById(mediaAssetRow.id);
    },
  };
}
