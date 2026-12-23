import { randomUUID } from 'node:crypto';

import request from 'supertest';

import { createGalleryRepository } from './gallery-repository.js';
import {
  CSRF_HEADERS,
  createTestApplicationFixture,
} from '../../test-support/create-test-application-fixture.js';

function extractCaptions(entries: unknown[]): string[] {
  return entries.map((entry) => (entry as { caption: string }).caption);
}

type Fixture = Awaited<ReturnType<typeof createTestApplicationFixture>>;

describe('gallery API', () => {
  let fixture: Fixture;
  let adminCookie: string;
  let adminUserId: string;

  beforeAll(async () => {
    fixture = await createTestApplicationFixture();
  });

  beforeEach(async () => {
    await fixture.clearAllRows();
    const adminUser = await fixture.createUser('admin');
    adminUserId = adminUser.id;
    adminCookie = fixture.buildSessionCookieHeader(adminUser.id);
  });

  async function createReadyMedia(purpose: 'gallery-photo' | 'gallery-video' | 'hero-slide-image') {
    const id = randomUUID();
    await fixture.mediaAssetRepository.insertPendingMediaAsset({
      id,
      purpose,
      originalFileName: 'photo.jpg',
      contentType: purpose === 'gallery-video' ? 'video/mp4' : 'image/jpeg',
      declaredSizeInBytes: 1000,
      originalStorageKey: null,
      publicStorageKey: `gallery/2026-12/${id}.webp`,
      uploadedByUserId: adminUserId,
    });
    await fixture.mediaAssetRepository.markMediaAssetReady(id, {
      widthInPixels: 1200,
      heightInPixels: 800,
    });
    return id;
  }

  async function createItem(overrides: Record<string, unknown> = {}) {
    return request(fixture.application)
      .post('/api/gallery-items')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ mediaId: await createReadyMedia('gallery-photo'), tag: 'Long Run', ...overrides });
  }

  it('adds items at the top and filters by tag', async () => {
    await createItem({ caption: 'Older' });
    await createItem({ caption: 'Newer', tag: 'Shoot' });

    const allResponse = await request(fixture.application)
      .get('/api/gallery-items')
      .set('Cookie', adminCookie);
    expect(extractCaptions(allResponse.body.items as unknown[])).toEqual(['Newer', 'Older']);
    expect(allResponse.body.tags).toEqual([
      { tag: 'Long Run', itemCount: 1 },
      { tag: 'Shoot', itemCount: 1 },
    ]);
    expect(allResponse.body).toMatchObject({ photoCount: 2, videoCount: 0 });

    const filtered = await request(fixture.application)
      .get('/api/gallery-items?tag=Shoot')
      .set('Cookie', adminCookie);
    expect(filtered.body.items).toHaveLength(1);
  });

  it('counts videos and accepts them', async () => {
    const videoItem = await createItem({ mediaId: await createReadyMedia('gallery-video') });
    expect(videoItem.status).toBe(201);
    expect(videoItem.body.item.media.mediaKind).toBe('video');

    const listResponse = await request(fixture.application)
      .get('/api/gallery-items')
      .set('Cookie', adminCookie);
    expect(listResponse.body.videoCount).toBe(1);
  });

  it('rejects media made for another purpose', async () => {
    const response = await createItem({ mediaId: await createReadyMedia('hero-slide-image') });
    expect(response.status).toBe(422);
  });

  it('shows only published items to visitors', async () => {
    await createItem({ caption: 'Visible' });
    const hiddenId = (await createItem({ caption: 'Hidden' })).body.item.id;

    const hideResponse = await request(fixture.application)
      .patch(`/api/gallery-items/${hiddenId}`)
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ published: false, caption: 'Hidden now' });
    expect(hideResponse.body.item).toMatchObject({ published: false, caption: 'Hidden now' });

    const publicResponse = await request(fixture.application).get('/api/public/gallery');
    expect(publicResponse.body.items).toHaveLength(1);
    expect(publicResponse.body.items[0].caption).toBe('Visible');
  });

  it('reorders items', async () => {
    const firstId = (await createItem({ caption: 'A' })).body.item.id;
    const secondId = (await createItem({ caption: 'B' })).body.item.id;

    const reorderResponse = await request(fixture.application)
      .put('/api/gallery-items/order')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ itemIds: [secondId, firstId] });
    expect(reorderResponse.status).toBe(204);

    const listResponse = await request(fixture.application)
      .get('/api/gallery-items')
      .set('Cookie', adminCookie);
    expect(extractCaptions(listResponse.body.items as unknown[])).toEqual(['B', 'A']);

    const partialResponse = await request(fixture.application)
      .put('/api/gallery-items/order')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ itemIds: [firstId] });
    expect(partialResponse.status).toBe(422);
  });

  it('deletes an item, blocks deleting its file meanwhile, and answers 404 for unknown ones', async () => {
    const created = await createItem();
    const itemId = created.body.item.id;
    const mediaId = created.body.item.media.id;

    const blocked = await request(fixture.application)
      .delete(`/api/media-assets/${mediaId}`)
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS);
    expect(blocked.status).toBe(409);

    const deleteResponse = await request(fixture.application)
      .delete(`/api/gallery-items/${itemId}`)
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS);
    expect(deleteResponse.status).toBe(204);

    const missing = await request(fixture.application)
      .patch(`/api/gallery-items/${itemId}`)
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ caption: 'x' });
    expect(missing.status).toBe(404);
  });

  it('validates the input', async () => {
    expect((await createItem({ tag: '' })).status).toBe(422);
    expect((await createItem({ mediaId: 'nope' })).status).toBe(422);
  });

  it('lets the admin filter by whether the website shows an item', async () => {
    await createItem({ caption: 'Visible' });
    await createItem({ caption: 'Secret', published: false });

    const listByVisibility = async (visibility: string) =>
      request(fixture.application)
        .get(`/api/gallery-items?visibility=${visibility}`)
        .set('Cookie', adminCookie);

    const shown = await listByVisibility('shown');
    expect(extractCaptions(shown.body.items as unknown[])).toEqual(['Visible']);
    expect(shown.body.totalCount).toBe(1);
    const hidden = await listByVisibility('hidden');
    expect(extractCaptions(hidden.body.items as unknown[])).toEqual(['Secret']);
    const everything = await listByVisibility('all');
    expect(everything.body).toMatchObject({ totalCount: 2, shownCount: 1, hiddenCount: 1 });
    expect((await listByVisibility('nonsense')).status).toBe(422);

    const publicResponse = await request(fixture.application).get(
      '/api/public/gallery?visibility=hidden',
    );
    expect(extractCaptions(publicResponse.body.items as unknown[])).toEqual(['Visible']);
  });

  // Defensive paths of the repository that the routes never reach.
  it('fails clearly when the item to update is missing', async () => {
    const repository = createGalleryRepository(fixture.database);
    await expect(repository.updateItem(randomUUID(), { caption: 'x' })).rejects.toThrow(
      'does not exist',
    );
  });

  it('reports empty results for an empty gallery', async () => {
    const repository = createGalleryRepository(fixture.database);
    expect(await repository.findItemById(randomUUID())).toBeNull();
    expect(await repository.findLowestSortOrder()).toBe(0);
    expect(await repository.countItemsByMediaKind()).toEqual({
      photoCount: 0,
      videoCount: 0,
      shownCount: 0,
      hiddenCount: 0,
    });
    expect(await repository.findItemsUsingMediaAsset(randomUUID())).toEqual([]);
  });
});
