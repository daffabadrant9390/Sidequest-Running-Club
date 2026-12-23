// Makes the smaller copies (480, 960 and 1600 px wide) of photos that were uploaded before smaller
// copies existed. Run it once from the backend folder: pnpm backfill:image-variants
// It reads each original from the private bucket and writes the copies to the public bucket.
// It never changes the full size file or the database, and running it again is safe.
import { parseEnvironment } from '../configuration/environment.js';
import { createDatabaseConnection } from '../database/create-database-connection.js';
import { buildImageVariantStorageKey } from '../features/media-uploads/build-storage-keys.js';
import { optimizeImageWithSharp } from '../features/media-uploads/image-optimizer.js';
import { createMediaAssetRepository } from '../features/media-uploads/media-asset-repository.js';
import { MEDIA_UPLOAD_RULES } from '../features/media-uploads/media-upload-rules.js';
import { createR2ObjectStorage } from '../features/media-uploads/object-storage.js';

const PAGE_SIZE = 50;
const ONE_YEAR_CACHE_CONTROL = 'public, max-age=31536000, immutable';

const environment = parseEnvironment(process.env);
const mediaAssetRepository = createMediaAssetRepository(
  createDatabaseConnection(environment.DATABASE_URL),
);
const objectStorage = createR2ObjectStorage(environment);

let processedPhotoCount = 0;
let failedPhotoCount = 0;
let offset = 0;
let hasMorePages = true;

while (hasMorePages) {
  const { mediaAssets, totalCount: currentTotalCount } =
    await mediaAssetRepository.listReadyMediaAssets({
      purpose: undefined,
      limit: PAGE_SIZE,
      offset,
    });
  hasMorePages = offset + PAGE_SIZE < currentTotalCount;
  offset += PAGE_SIZE;

  for (const mediaAsset of mediaAssets) {
    const isPhoto = MEDIA_UPLOAD_RULES[mediaAsset.purpose].mediaKind === 'image';
    if (!isPhoto || !mediaAsset.originalStorageKey || !mediaAsset.publicStorageKey) {
      continue;
    }
    try {
      const originalImageBuffer = await objectStorage.readObject({
        bucketKind: 'originals',
        storageKey: mediaAsset.originalStorageKey,
      });
      const optimizedImage = await optimizeImageWithSharp(originalImageBuffer);
      for (const imageVariant of optimizedImage.smallerVariants) {
        await objectStorage.writeObject({
          bucketKind: 'public',
          storageKey: buildImageVariantStorageKey(
            mediaAsset.publicStorageKey,
            imageVariant.widthInPixels,
          ),
          body: imageVariant.imageBuffer,
          contentType: optimizedImage.contentType,
          cacheControl: ONE_YEAR_CACHE_CONTROL,
        });
      }
      processedPhotoCount += 1;
    } catch (error) {
      failedPhotoCount += 1;
      process.stderr.write(
        `Could not process ${mediaAsset.originalFileName} (${mediaAsset.id}): ${
          error instanceof Error ? error.message : String(error)
        }\n`,
      );
    }
  }
}

process.stdout.write(
  `Done. Smaller copies made for ${processedPhotoCount} photos, ${failedPhotoCount} failed.\n`,
);
process.exit(failedPhotoCount > 0 ? 1 : 0);
