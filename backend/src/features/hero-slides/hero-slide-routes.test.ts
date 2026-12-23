import { randomUUID } from 'node:crypto';

import request from 'supertest';

import { createHeroSlideRepository } from './hero-slide-repository.js';
import {
  CSRF_HEADERS,
  createTestApplicationFixture,
} from '../../test-support/create-test-application-fixture.js';

function extractHeadlines(entries: unknown[]): string[] {
  return entries.map((entry) => (entry as { headline: string }).headline);
}

type Fixture = Awaited<ReturnType<typeof createTestApplicationFixture>>;

describe('hero slides API', () => {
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

  async function createReadyMedia(
    purpose: 'hero-slide-image' | 'hero-slide-video' | 'gallery-photo',
  ) {
    const id = randomUUID();
    await fixture.mediaAssetRepository.insertPendingMediaAsset({
      id,
      purpose,
      originalFileName: 'photo.jpg',
      contentType: 'image/jpeg',
      declaredSizeInBytes: 1000,
      originalStorageKey: null,
      publicStorageKey: `hero/2026-12/${id}.webp`,
      uploadedByUserId: adminUserId,
    });
    await fixture.mediaAssetRepository.markMediaAssetReady(id, {
      widthInPixels: 2400,
      heightInPixels: 1350,
    });
    return id;
  }

  async function createSlide(overrides: Record<string, unknown> = {}) {
    return request(fixture.application)
      .post('/api/hero-slides')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({
        headline: 'Run with us',
        altText: 'Runners at sunrise',
        desktopMediaId: await createReadyMedia('hero-slide-image'),
        ...overrides,
      });
  }

  it('creates slides in order and shows only active ones to visitors', async () => {
    const first = await createSlide({ headline: 'First' });
    await createSlide({ headline: 'Second', active: false });

    expect(first.status).toBe(201);
    expect(first.body.slide).toMatchObject({ headline: 'First', focusX: 50, active: true });
    expect(first.body.slide.desktopMedia.publicUrl).toContain('https://media.example.test/hero/');

    const adminList = await request(fixture.application)
      .get('/api/hero-slides')
      .set('Cookie', adminCookie);
    const publicList = await request(fixture.application).get('/api/public/hero-slides');

    expect(extractHeadlines(adminList.body.slides as unknown[])).toEqual(['First', 'Second']);
    expect(publicList.body.slides).toHaveLength(1);
    expect(adminList.body).toMatchObject({ totalCount: 2, shownCount: 1, hiddenCount: 1 });
  });

  it('filters the admin list by website visibility and keeps the counts of everything', async () => {
    await createSlide({ headline: 'First' });
    await createSlide({ headline: 'Second', active: false });

    const fetchList = (query: string) =>
      request(fixture.application).get(`/api/hero-slides${query}`).set('Cookie', adminCookie);
    const shownList = await fetchList('?visibility=shown');
    const hiddenList = await fetchList('?visibility=hidden');
    const everySlide = await fetchList('?visibility=all');
    const invalidFilter = await fetchList('?visibility=nonsense');

    expect(extractHeadlines(shownList.body.slides as unknown[])).toEqual(['First']);
    expect(extractHeadlines(hiddenList.body.slides as unknown[])).toEqual(['Second']);
    expect(hiddenList.body).toMatchObject({ totalCount: 2, shownCount: 1, hiddenCount: 1 });
    expect(everySlide.body.slides).toHaveLength(2);
    expect(invalidFilter.status).toBe(422);
  });

  it('accepts a video for desktop but only a picture for mobile', async () => {
    const videoSlide = await createSlide({
      desktopMediaId: await createReadyMedia('hero-slide-video'),
    });
    const badMobile = await createSlide({
      mobileMediaId: await createReadyMedia('hero-slide-video'),
    });
    const wrongPurpose = await createSlide({
      desktopMediaId: await createReadyMedia('gallery-photo'),
    });

    expect(videoSlide.status).toBe(201);
    expect(badMobile.status).toBe(422);
    expect(wrongPurpose.status).toBe(422);
  });

  it('refuses a seventh active slide', async () => {
    for (let slideNumber = 0; slideNumber < 6; slideNumber += 1) {
      expect((await createSlide()).status).toBe(201);
    }
    const seventh = await createSlide();

    expect(seventh.status).toBe(422);
    expect(seventh.body.error.code).toBe('TOO_MANY_ACTIVE_HERO_SLIDES');
    expect((await createSlide({ active: false })).status).toBe(201);
  });

  it('updates a slide and answers 404 for an unknown one', async () => {
    const slideId = (await createSlide()).body.slide.id;

    const updateResponse = await request(fixture.application)
      .patch(`/api/hero-slides/${slideId}`)
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ headline: 'New headline', focusX: 20, active: false });
    expect(updateResponse.body.slide).toMatchObject({
      headline: 'New headline',
      focusX: 20,
      active: false,
    });

    const unknownResponse = await request(fixture.application)
      .patch(`/api/hero-slides/${randomUUID()}`)
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ headline: 'x' });
    expect(unknownResponse.status).toBe(404);
  });

  it('reorders slides and rejects an incomplete list', async () => {
    const firstId = (await createSlide({ headline: 'A' })).body.slide.id;
    const secondId = (await createSlide({ headline: 'B' })).body.slide.id;

    const reorderResponse = await request(fixture.application)
      .put('/api/hero-slides/order')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ slideIds: [secondId, firstId] });
    expect(extractHeadlines(reorderResponse.body.slides as unknown[])).toEqual(['B', 'A']);

    const badResponse = await request(fixture.application)
      .put('/api/hero-slides/order')
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS)
      .send({ slideIds: [firstId] });
    expect(badResponse.status).toBe(422);
  });

  it('deletes a slide, and its picture can then be deleted', async () => {
    const created = await createSlide();
    const slideId = created.body.slide.id;
    const mediaId = created.body.slide.desktopMedia.id;

    const blocked = await request(fixture.application)
      .delete(`/api/media-assets/${mediaId}`)
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.message).toContain('hero slide "Run with us"');

    const deleteResponse = await request(fixture.application)
      .delete(`/api/hero-slides/${slideId}`)
      .set('Cookie', adminCookie)
      .set(CSRF_HEADERS);
    expect(deleteResponse.status).toBe(204);
    expect(
      (
        await request(fixture.application)
          .delete(`/api/hero-slides/${slideId}`)
          .set('Cookie', adminCookie)
          .set(CSRF_HEADERS)
      ).status,
    ).toBe(404);
  });

  it('validates the input', async () => {
    expect((await createSlide({ headline: '' })).status).toBe(422);
    expect((await createSlide({ buttonUrl: 'javascript:alert(1)' })).status).toBe(422);
    expect((await createSlide({ focusX: 150 })).status).toBe(422);
    expect((await createSlide({ buttonUrl: '/weekly-run', buttonLabel: 'Join' })).status).toBe(201);
  });

  // Defensive paths of the repository that the routes never reach.
  it('fails clearly when the slide to update is missing', async () => {
    const repository = createHeroSlideRepository(fixture.database);
    await expect(repository.updateSlide(randomUUID(), { headline: 'x' })).rejects.toThrow(
      'does not exist',
    );
  });

  it('reports empty results when there are no slides', async () => {
    const repository = createHeroSlideRepository(fixture.database);
    expect(await repository.findSlideById(randomUUID())).toBeNull();
    expect(await repository.findHighestSortOrder()).toBe(-1);
    expect(await repository.countActiveSlides()).toBe(0);
    expect(await repository.countSlides()).toBe(0);
    expect(await repository.findSlidesUsingMediaAsset(randomUUID())).toEqual([]);
  });
});
