import { createInMemoryTestDatabase } from '../../database/create-in-memory-test-database.js';
import { createInMemoryObjectStorage } from '../../test-support/create-in-memory-object-storage.js';
import { createTestJpegBuffer } from '../../test-support/create-test-image-buffer.js';
import type { AuthenticatedUser } from '../authentication/authentication-types.js';
import { createUserRepository } from '../authentication/user-repository.js';
import { buildImageVariantStorageKey } from './build-storage-keys.js';
import { optimizeImageWithSharp } from './image-optimizer.js';
import { createMediaAssetRepository, type MediaAssetRepository } from './media-asset-repository.js';
import { createMediaUploadService, type MediaUploadService } from './media-upload-service.js';

const publicMediaBaseUrl = 'https://media.example.test';

describe('media upload service', () => {
  let mediaUploadService: MediaUploadService;
  let mediaAssetRepository: MediaAssetRepository;
  let inMemoryObjectStorage: ReturnType<typeof createInMemoryObjectStorage>;
  let adminUser: AuthenticatedUser;

  beforeAll(async () => {
    const database = await createInMemoryTestDatabase();
    const createdAdmin = await createUserRepository(database).createUser({
      email: 'admin@example.test',
      displayName: 'Admin',
      passwordHash: 'hash',
      role: 'admin',
    });
    adminUser = {
      id: createdAdmin.id,
      email: createdAdmin.email,
      displayName: createdAdmin.displayName,
      phoneNumber: null,
      role: 'admin',
      mustChangePassword: false,
    };
    mediaAssetRepository = createMediaAssetRepository(database);
  });

  beforeEach(() => {
    inMemoryObjectStorage = createInMemoryObjectStorage();
    mediaUploadService = createMediaUploadService({
      mediaAssetRepository,
      objectStorage: inMemoryObjectStorage.objectStorage,
      optimizeImage: optimizeImageWithSharp,
      publicMediaBaseUrl,
      getCurrentTime: () => new Date('2026-12-20T10:00:00+07:00'),
    });
  });

  async function startPhotoUpload(
    purpose: 'gallery-photo' | 'weekly-run-banner' = 'gallery-photo',
  ) {
    const createdUpload = await mediaUploadService.createUpload(
      {
        purpose,
        originalFileName: 'run.jpg',
        contentType: 'image/jpeg',
        sizeInBytes: 5000,
        runDate: '2026-12-27',
      },
      adminUser,
    );
    const savedRow = await mediaAssetRepository.findMediaAssetById(createdUpload.mediaAsset.id);
    if (!savedRow?.originalStorageKey) {
      throw new Error('The photo upload should have an original storage key.');
    }
    return { createdUpload, savedRow, originalStorageKey: savedRow.originalStorageKey };
  }

  describe('createUpload', () => {
    it('saves the paths to the database and returns an upload address in the private bucket', async () => {
      const { createdUpload, savedRow } = await startPhotoUpload();

      expect(savedRow).toMatchObject({
        status: 'pending-upload',
        purpose: 'gallery-photo',
        uploadedByUserId: adminUser.id,
        declaredSizeInBytes: 5000,
      });
      expect(savedRow.originalStorageKey).toMatch(/^gallery\/2026-12\/.+\.jpg$/);
      expect(savedRow.publicStorageKey).toMatch(/^gallery\/2026-12\/.+\.webp$/);
      expect(createdUpload.upload).toMatchObject({
        method: 'PUT',
        headers: { 'Content-Type': 'image/jpeg' },
        expiresInSeconds: 300,
      });
      expect(createdUpload.upload.url).toContain(`/originals/${savedRow.originalStorageKey}`);
      expect(createdUpload.mediaAsset.publicUrl).toBeNull();
    });

    it('sends a video straight to the public bucket', async () => {
      const createdUpload = await mediaUploadService.createUpload(
        {
          purpose: 'hero-slide-video',
          originalFileName: 'hero.mp4',
          contentType: 'video/mp4',
          sizeInBytes: 1_000_000,
        },
        adminUser,
      );
      const savedRow = await mediaAssetRepository.findMediaAssetById(createdUpload.mediaAsset.id);

      expect(savedRow?.originalStorageKey).toBeNull();
      expect(savedRow?.publicStorageKey).toMatch(/^hero\/2026-12\/.+\.mp4$/);
      expect(createdUpload.upload.url).toContain('/public/hero/2026-12/');
    });

    it('saves the images of a run in a folder named after the date of the run', async () => {
      const { savedRow } = await startPhotoUpload('weekly-run-banner');

      expect(savedRow.originalStorageKey).toMatch(/^runs\/2026-12-27\/banner\/.+\.jpg$/);
      expect(savedRow.publicStorageKey).toMatch(/^runs\/2026-12-27\/banner\/.+\.webp$/);
    });

    it('asks for the run date when a run image is uploaded without it', async () => {
      await expect(
        mediaUploadService.createUpload(
          {
            purpose: 'weekly-run-map',
            originalFileName: 'map.jpg',
            contentType: 'image/jpeg',
            sizeInBytes: 1000,
          },
          adminUser,
        ),
      ).rejects.toMatchObject({ statusCode: 422, errorCode: 'RUN_DATE_REQUIRED' });
    });

    it('rejects a file type that is not allowed for the purpose', async () => {
      await expect(
        mediaUploadService.createUpload(
          {
            purpose: 'gallery-photo',
            originalFileName: 'clip.mp4',
            contentType: 'video/mp4',
            sizeInBytes: 1000,
          },
          adminUser,
        ),
      ).rejects.toMatchObject({ statusCode: 422, errorCode: 'FILE_TYPE_NOT_ALLOWED' });
    });

    it('rejects a file that is larger than the limit', async () => {
      await expect(
        mediaUploadService.createUpload(
          {
            purpose: 'weekly-run-banner',
            originalFileName: 'big.jpg',
            contentType: 'image/jpeg',
            sizeInBytes: 10 * 1024 * 1024 + 1,
          },
          adminUser,
        ),
      ).rejects.toMatchObject({ statusCode: 422, errorCode: 'FILE_TOO_LARGE' });
    });
  });

  describe('completeUpload', () => {
    it('processes a photo, publishes it and keeps the original private', async () => {
      const { createdUpload, savedRow, originalStorageKey } = await startPhotoUpload();
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: originalStorageKey,
        body: await createTestJpegBuffer({ widthInPixels: 3000, heightInPixels: 1500 }),
        contentType: 'image/jpeg',
      });

      const completedMediaAsset = await mediaUploadService.completeUpload(
        createdUpload.mediaAsset.id,
      );

      expect(completedMediaAsset).toMatchObject({
        status: 'ready',
        widthInPixels: 2400,
        heightInPixels: 1200,
        publicUrl: `${publicMediaBaseUrl}/${savedRow.publicStorageKey}`,
      });
      expect(inMemoryObjectStorage.hasObject('public', savedRow.publicStorageKey as string)).toBe(
        true,
      );
      expect(inMemoryObjectStorage.hasObject('originals', originalStorageKey)).toBe(true);
    });

    it('returns the same result when completed twice', async () => {
      const { createdUpload, originalStorageKey } = await startPhotoUpload();
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: originalStorageKey,
        body: await createTestJpegBuffer({ widthInPixels: 100, heightInPixels: 100 }),
        contentType: 'image/jpeg',
      });

      const firstResult = await mediaUploadService.completeUpload(createdUpload.mediaAsset.id);
      const secondResult = await mediaUploadService.completeUpload(createdUpload.mediaAsset.id);

      expect(secondResult).toEqual(firstResult);
    });

    it('marks a video ready once it has arrived in the public bucket', async () => {
      const createdUpload = await mediaUploadService.createUpload(
        {
          purpose: 'gallery-video',
          originalFileName: 'clip.mov',
          contentType: 'video/quicktime',
          sizeInBytes: 2_000_000,
        },
        adminUser,
      );
      const savedRow = await mediaAssetRepository.findMediaAssetById(createdUpload.mediaAsset.id);
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'public',
        storageKey: savedRow?.publicStorageKey as string,
        body: Buffer.alloc(2000),
        contentType: 'video/quicktime',
      });

      const completedMediaAsset = await mediaUploadService.completeUpload(
        createdUpload.mediaAsset.id,
      );

      expect(completedMediaAsset).toMatchObject({
        status: 'ready',
        mediaKind: 'video',
        widthInPixels: null,
        publicUrl: `${publicMediaBaseUrl}/${savedRow?.publicStorageKey}`,
      });
    });

    it('asks to upload first when the file has not arrived, and stays pending', async () => {
      const { createdUpload } = await startPhotoUpload();

      await expect(
        mediaUploadService.completeUpload(createdUpload.mediaAsset.id),
      ).rejects.toMatchObject({ statusCode: 409, errorCode: 'UPLOAD_NOT_FOUND_IN_STORAGE' });
      await expect(
        mediaAssetRepository.findMediaAssetById(createdUpload.mediaAsset.id),
      ).resolves.toMatchObject({ status: 'pending-upload' });
    });

    it('rejects and removes a file that is bigger than the limit', async () => {
      const { createdUpload, originalStorageKey } = await startPhotoUpload('weekly-run-banner');
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: originalStorageKey,
        body: Buffer.alloc(10 * 1024 * 1024 + 1),
        contentType: 'image/jpeg',
      });

      await expect(
        mediaUploadService.completeUpload(createdUpload.mediaAsset.id),
      ).rejects.toMatchObject({ statusCode: 422, errorCode: 'FILE_TOO_LARGE' });
      expect(inMemoryObjectStorage.hasObject('originals', originalStorageKey)).toBe(false);
      await expect(
        mediaAssetRepository.findMediaAssetById(createdUpload.mediaAsset.id),
      ).resolves.toMatchObject({ status: 'failed' });
    });

    it('rejects a file whose content type differs from what was announced', async () => {
      const { createdUpload, originalStorageKey } = await startPhotoUpload();
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: originalStorageKey,
        body: Buffer.from('data'),
        contentType: 'application/pdf',
      });

      await expect(
        mediaUploadService.completeUpload(createdUpload.mediaAsset.id),
      ).rejects.toMatchObject({ statusCode: 422, errorCode: 'FILE_TYPE_NOT_ALLOWED' });
    });

    it('rejects a file that has no content type', async () => {
      const { createdUpload, originalStorageKey } = await startPhotoUpload();
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: originalStorageKey,
        body: Buffer.from('data'),
        contentType: undefined,
      });

      await expect(
        mediaUploadService.completeUpload(createdUpload.mediaAsset.id),
      ).rejects.toMatchObject({ errorCode: 'FILE_TYPE_NOT_ALLOWED' });
    });

    it('accepts a content type that carries extra parameters', async () => {
      const { createdUpload, originalStorageKey } = await startPhotoUpload();
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: originalStorageKey,
        body: await createTestJpegBuffer({ widthInPixels: 50, heightInPixels: 50 }),
        contentType: 'IMAGE/JPEG; charset=binary',
      });

      await expect(
        mediaUploadService.completeUpload(createdUpload.mediaAsset.id),
      ).resolves.toMatchObject({ status: 'ready' });
    });

    it('fails an upload that is not really an image and refuses to retry it', async () => {
      const { createdUpload, originalStorageKey } = await startPhotoUpload();
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: originalStorageKey,
        body: Buffer.from('this is not a picture'),
        contentType: 'image/jpeg',
      });

      await expect(
        mediaUploadService.completeUpload(createdUpload.mediaAsset.id),
      ).rejects.toMatchObject({ statusCode: 422, errorCode: 'IMAGE_PROCESSING_FAILED' });
      await expect(
        mediaUploadService.completeUpload(createdUpload.mediaAsset.id),
      ).rejects.toMatchObject({ statusCode: 409, errorCode: 'MEDIA_UPLOAD_FAILED' });
    });

    it('answers not found for an unknown id', async () => {
      await expect(
        mediaUploadService.completeUpload('00000000-0000-4000-8000-000000000000'),
      ).rejects.toMatchObject({ statusCode: 404, errorCode: 'MEDIA_ASSET_NOT_FOUND' });
    });
  });

  describe('reading and deleting', () => {
    it('lists only finished uploads, with pagination details', async () => {
      const { createdUpload, originalStorageKey } = await startPhotoUpload();
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: originalStorageKey,
        body: await createTestJpegBuffer({ widthInPixels: 100, heightInPixels: 100 }),
        contentType: 'image/jpeg',
      });
      await mediaUploadService.completeUpload(createdUpload.mediaAsset.id);
      await startPhotoUpload();

      const listResult = await mediaUploadService.listMediaAssets({
        purpose: 'gallery-photo',
        page: 1,
        pageSize: 100,
      });

      expect(listResult.page).toBe(1);
      expect(listResult.pageSize).toBe(100);
      expect(listResult.mediaAssets.every((mediaAsset) => mediaAsset.status === 'ready')).toBe(
        true,
      );
      expect(listResult.mediaAssets.map((mediaAsset) => mediaAsset.id)).toContain(
        createdUpload.mediaAsset.id,
      );
    });

    it('gets one upload and answers not found for an unknown id', async () => {
      const { createdUpload } = await startPhotoUpload();

      await expect(
        mediaUploadService.getMediaAsset(createdUpload.mediaAsset.id),
      ).resolves.toMatchObject({ id: createdUpload.mediaAsset.id });
      await expect(
        mediaUploadService.getMediaAsset('00000000-0000-4000-8000-000000000000'),
      ).rejects.toMatchObject({ errorCode: 'MEDIA_ASSET_NOT_FOUND' });
    });

    it('deletes a photo from both buckets and from the database', async () => {
      const { createdUpload, savedRow, originalStorageKey } = await startPhotoUpload();
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: originalStorageKey,
        body: await createTestJpegBuffer({ widthInPixels: 100, heightInPixels: 100 }),
        contentType: 'image/jpeg',
      });
      await mediaUploadService.completeUpload(createdUpload.mediaAsset.id);

      await mediaUploadService.deleteMediaAsset(createdUpload.mediaAsset.id);

      expect(inMemoryObjectStorage.hasObject('originals', originalStorageKey)).toBe(false);
      expect(inMemoryObjectStorage.hasObject('public', savedRow.publicStorageKey as string)).toBe(
        false,
      );
      await expect(
        mediaAssetRepository.findMediaAssetById(createdUpload.mediaAsset.id),
      ).resolves.toBeNull();
    });

    it('saves smaller copies of a large photo and removes them when the photo is deleted', async () => {
      const { createdUpload, savedRow, originalStorageKey } = await startPhotoUpload();
      inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: originalStorageKey,
        body: await createTestJpegBuffer({ widthInPixels: 2000, heightInPixels: 1000 }),
        contentType: 'image/jpeg',
      });

      const completedMediaAsset = await mediaUploadService.completeUpload(
        createdUpload.mediaAsset.id,
      );

      const fullKey = savedRow.publicStorageKey as string;
      expect(completedMediaAsset.smallerVersions).toHaveLength(3);
      for (const width of [480, 960, 1600]) {
        expect(
          inMemoryObjectStorage.hasObject('public', buildImageVariantStorageKey(fullKey, width)),
        ).toBe(true);
      }

      await mediaUploadService.deleteMediaAsset(createdUpload.mediaAsset.id);

      for (const width of [480, 960, 1600]) {
        expect(
          inMemoryObjectStorage.hasObject('public', buildImageVariantStorageKey(fullKey, width)),
        ).toBe(false);
      }
    });

    it('deletes a video that has no original', async () => {
      const createdUpload = await mediaUploadService.createUpload(
        {
          purpose: 'hero-slide-video',
          originalFileName: 'hero.mp4',
          contentType: 'video/mp4',
          sizeInBytes: 1000,
        },
        adminUser,
      );

      await mediaUploadService.deleteMediaAsset(createdUpload.mediaAsset.id);

      await expect(
        mediaAssetRepository.findMediaAssetById(createdUpload.mediaAsset.id),
      ).resolves.toBeNull();
    });
  });
});
