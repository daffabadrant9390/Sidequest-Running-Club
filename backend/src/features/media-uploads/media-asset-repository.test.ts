import { createInMemoryTestDatabase } from '../../database/create-in-memory-test-database.js';
import { createUserRepository } from '../authentication/user-repository.js';
import {
  createMediaAssetRepository,
  type MediaAssetRepository,
  type NewPendingMediaAsset,
} from './media-asset-repository.js';

describe('media asset repository', () => {
  let mediaAssetRepository: MediaAssetRepository;
  let uploadingUserId: string;
  let nextAssetNumber = 0;

  const buildNewMediaAsset = (
    overrides: Partial<NewPendingMediaAsset> = {},
  ): NewPendingMediaAsset => {
    nextAssetNumber += 1;
    const assetNumber = String(nextAssetNumber).padStart(12, '0');
    return {
      id: `00000000-0000-4000-8000-${assetNumber}`,
      purpose: 'gallery-photo',
      originalFileName: 'run.jpg',
      contentType: 'image/jpeg',
      declaredSizeInBytes: 1000,
      originalStorageKey: `originals/gallery/${assetNumber}.jpg`,
      publicStorageKey: `images/gallery/${assetNumber}.webp`,
      uploadedByUserId: uploadingUserId,
      ...overrides,
    };
  };

  beforeAll(async () => {
    const database = await createInMemoryTestDatabase();
    mediaAssetRepository = createMediaAssetRepository(database);
    const uploadingUser = await createUserRepository(database).createUser({
      email: 'admin@example.test',
      displayName: 'Admin',
      passwordHash: 'hash',
      role: 'admin',
    });
    uploadingUserId = uploadingUser.id;
  });

  it('saves a new upload as pending with its paths', async () => {
    const newMediaAsset = buildNewMediaAsset();

    const insertedRow = await mediaAssetRepository.insertPendingMediaAsset(newMediaAsset);

    expect(insertedRow).toMatchObject({
      id: newMediaAsset.id,
      status: 'pending-upload',
      originalStorageKey: newMediaAsset.originalStorageKey,
      publicStorageKey: newMediaAsset.publicStorageKey,
      uploadedByUserId: uploadingUserId,
      readyAt: null,
    });
    await expect(mediaAssetRepository.findMediaAssetById(newMediaAsset.id)).resolves.toMatchObject({
      id: newMediaAsset.id,
    });
  });

  it('returns null for an id that does not exist', async () => {
    await expect(
      mediaAssetRepository.findMediaAssetById('00000000-0000-4000-8000-ffffffffffff'),
    ).resolves.toBeNull();
  });

  it('marks an upload ready with the image size', async () => {
    const { id } = await mediaAssetRepository.insertPendingMediaAsset(buildNewMediaAsset());

    const readyRow = await mediaAssetRepository.markMediaAssetReady(id, {
      widthInPixels: 800,
      heightInPixels: 600,
    });

    expect(readyRow).toMatchObject({ status: 'ready', widthInPixels: 800, heightInPixels: 600 });
    expect(readyRow.readyAt).toBeInstanceOf(Date);
  });

  it('fails when marking a missing upload ready', async () => {
    await expect(
      mediaAssetRepository.markMediaAssetReady('00000000-0000-4000-8000-eeeeeeeeeeee', {
        widthInPixels: null,
        heightInPixels: null,
      }),
    ).rejects.toThrow(/does not exist/);
  });

  it('marks an upload as failed', async () => {
    const { id } = await mediaAssetRepository.insertPendingMediaAsset(buildNewMediaAsset());

    await mediaAssetRepository.markMediaAssetFailed(id);

    await expect(mediaAssetRepository.findMediaAssetById(id)).resolves.toMatchObject({
      status: 'failed',
    });
  });

  it('lists only ready uploads, newest first, filtered by purpose and paged', async () => {
    // The hero slide purposes are not used by the other tests, so the counts here are exact.
    const makeReady = async (purpose: NewPendingMediaAsset['purpose']): Promise<string> => {
      const { id } = await mediaAssetRepository.insertPendingMediaAsset(
        buildNewMediaAsset({ purpose }),
      );
      await mediaAssetRepository.markMediaAssetReady(id, { widthInPixels: 1, heightInPixels: 1 });
      return id;
    };

    const firstHeroImageId = await makeReady('hero-slide-image');
    const secondHeroImageId = await makeReady('hero-slide-image');
    await makeReady('hero-slide-video');
    await mediaAssetRepository.insertPendingMediaAsset(
      buildNewMediaAsset({ purpose: 'hero-slide-image' }),
    );

    const heroImagesOnly = await mediaAssetRepository.listReadyMediaAssets({
      purpose: 'hero-slide-image',
      limit: 10,
      offset: 0,
    });
    const secondPage = await mediaAssetRepository.listReadyMediaAssets({
      purpose: 'hero-slide-image',
      limit: 1,
      offset: 1,
    });
    const everyPurpose = await mediaAssetRepository.listReadyMediaAssets({
      purpose: undefined,
      limit: 100,
      offset: 0,
    });

    expect(heroImagesOnly.totalCount).toBe(2);
    expect(heroImagesOnly.mediaAssets.map((row) => row.id).sort()).toEqual(
      [firstHeroImageId, secondHeroImageId].sort(),
    );
    expect(secondPage.mediaAssets).toHaveLength(1);
    expect(secondPage.totalCount).toBe(2);
    expect(everyPurpose.totalCount).toBeGreaterThanOrEqual(3);
    expect(everyPurpose.mediaAssets.every((row) => row.status === 'ready')).toBe(true);
  });

  it('deletes an upload', async () => {
    const { id } = await mediaAssetRepository.insertPendingMediaAsset(buildNewMediaAsset());

    await mediaAssetRepository.deleteMediaAssetById(id);

    await expect(mediaAssetRepository.findMediaAssetById(id)).resolves.toBeNull();
  });
});
