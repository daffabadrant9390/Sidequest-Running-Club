import { randomUUID } from 'node:crypto';

import request from 'supertest';

import {
  CSRF_HEADERS,
  createTestApplicationFixture,
} from '../../test-support/create-test-application-fixture.js';

function listTitles(responseBody: { runs: { title: string }[] }): string[] {
  return responseBody.runs.map((run) => run.title);
}

function listNames(responseBody: { registrations: { fullName: string }[] }): string[] {
  return responseBody.registrations.map((registration) => registration.fullName);
}

type Fixture = Awaited<ReturnType<typeof createTestApplicationFixture>>;

// The fixture clock is 2026-12-17 17:00 in Jakarta.
const UPCOMING_RUN_DATE = '2026-12-20';

describe('runs and registrations API', () => {
  let fixture: Fixture;
  let adminCookie: string;
  let memberCookie: string;
  let adminUserId: string;

  beforeAll(async () => {
    fixture = await createTestApplicationFixture();
  });

  beforeEach(async () => {
    await fixture.clearAllRows();
    const adminUser = await fixture.createUser('admin');
    adminUserId = adminUser.id;
    adminCookie = fixture.buildSessionCookieHeader(adminUser.id);
    memberCookie = fixture.buildSessionCookieHeader((await fixture.createUser('member')).id);
  });

  async function createReadyMedia(
    purpose: 'weekly-run-banner' | 'weekly-run-map' | 'gallery-photo',
  ) {
    const id = randomUUID();
    await fixture.mediaAssetRepository.insertPendingMediaAsset({
      id,
      purpose,
      originalFileName: 'photo.jpg',
      contentType: 'image/jpeg',
      declaredSizeInBytes: 1000,
      originalStorageKey: `originals/x/${id}.jpg`,
      publicStorageKey: `images/x/${id}.webp`,
      uploadedByUserId: adminUserId,
    });
    await fixture.mediaAssetRepository.markMediaAssetReady(id, {
      widthInPixels: 1200,
      heightInPixels: 800,
    });
    return id;
  }

  const adminRequest = {
    post: (path: string) =>
      request(fixture.application).post(path).set(CSRF_HEADERS).set('Cookie', adminCookie),
    patch: (path: string) =>
      request(fixture.application).patch(path).set(CSRF_HEADERS).set('Cookie', adminCookie),
    get: (path: string) => request(fixture.application).get(path).set('Cookie', adminCookie),
    delete: (path: string) =>
      request(fixture.application).delete(path).set(CSRF_HEADERS).set('Cookie', adminCookie),
  };

  const baseRunBody = {
    title: 'Sunday Long Run',
    runDate: UPCOMING_RUN_DATE,
    kumpulTime: '06:00',
    meetingPointName: 'Monas Gate',
    distanceOptions: ['5K', '10K'],
    paceGroups: ['Easy', 'Steady'],
    capacity: 2,
  };

  async function createPublishedRun(overrides: Record<string, unknown> = {}) {
    const bannerMediaId = await createReadyMedia('weekly-run-banner');
    const created = await adminRequest
      .post('/api/runs')
      .send({ ...baseRunBody, bannerMediaId, ...overrides });
    expect(created.status).toBe(201);
    const published = await adminRequest.post(`/api/runs/${created.body.run.id}/publish`);
    expect(published.status).toBe(200);
    return { run: published.body.run, bannerMediaId };
  }

  const registrationBody = (whatsappNumber: string, overrides: Record<string, unknown> = {}) => ({
    fullName: 'Dina',
    email: `runner-${whatsappNumber.replace(/\D/g, '')}@example.test`,
    whatsappNumber,
    isFirstTime: false,
    distance: '5K',
    paceGroup: 'Easy',
    ...overrides,
  });

  const submitRegistration = (runId: string, body: Record<string, unknown>) =>
    request(fixture.application)
      .post(`/api/public/runs/${runId}/registrations`)
      .set(CSRF_HEADERS)
      .send(body);

  describe('access', () => {
    it('needs a sign-in for admin routes', async () => {
      const response = await request(fixture.application).get('/api/runs');
      expect(response.status).toBe(401);
    });

    it('keeps members out of admin routes', async () => {
      const response = await request(fixture.application)
        .get('/api/runs')
        .set('Cookie', memberCookie);
      expect(response.status).toBe(403);
    });
  });

  describe('admin run management', () => {
    it('creates a draft run with a slug and no public registration yet', async () => {
      const response = await adminRequest.post('/api/runs').send(baseRunBody);
      expect(response.status).toBe(201);
      expect(response.body.run).toMatchObject({
        slug: 'sunday-long-run-2026-12-20',
        status: 'draft',
        kind: 'weekly',
        kumpulTime: '06:00',
        capacity: 2,
        registeredCount: 0,
        spotsLeft: 2,
        registrationState: 'open',
        banner: null,
      });
    });

    it('adds a number to the slug when the address is taken', async () => {
      await adminRequest.post('/api/runs').send(baseRunBody);
      const second = await adminRequest.post('/api/runs').send(baseRunBody);
      expect(second.body.run.slug).toBe('sunday-long-run-2026-12-20-2');
    });

    it('rejects missing and invalid fields', async () => {
      const response = await adminRequest
        .post('/api/runs')
        .send({ title: 'x', runDate: 'tomorrow' });
      expect(response.status).toBe(422);
    });

    it('rejects a banner that was made for another purpose', async () => {
      const galleryMediaId = await createReadyMedia('gallery-photo');
      const response = await adminRequest
        .post('/api/runs')
        .send({ ...baseRunBody, bannerMediaId: galleryMediaId });
      expect(response.status).toBe(422);
    });

    it('rejects a banner that does not exist', async () => {
      const response = await adminRequest
        .post('/api/runs')
        .send({ ...baseRunBody, bannerMediaId: randomUUID() });
      expect(response.status).toBe(422);
    });

    it('accepts maps made for runs', async () => {
      const mapId = await createReadyMedia('weekly-run-map');
      const response = await adminRequest
        .post('/api/runs')
        .send({ ...baseRunBody, meetingMapMediaId: mapId, routeMapMediaId: mapId });
      expect(response.status).toBe(201);
      expect(response.body.run.meetingMap.publicUrl).toContain(`images/x/${mapId}.webp`);
    });

    it('refuses to publish without a banner', async () => {
      const created = await adminRequest.post('/api/runs').send(baseRunBody);
      const response = await adminRequest.post(`/api/runs/${created.body.run.id}/publish`);
      expect(response.status).toBe(422);
      expect(response.body.error.code).toBe('RUN_NOT_READY_TO_PUBLISH');
    });

    it('publishes, keeps the first publish time, and unpublishes', async () => {
      const { run } = await createPublishedRun();
      expect(run.status).toBe('published');
      expect(run.banner.widthInPixels).toBe(1200);

      const publishedAgain = await adminRequest.post(`/api/runs/${run.id}/publish`);
      expect(publishedAgain.body.run.publishedAt).toBe(run.publishedAt);

      const unpublished = await adminRequest.post(`/api/runs/${run.id}/unpublish`);
      expect(unpublished.body.run.status).toBe('draft');

      const archived = await adminRequest.post(`/api/runs/${run.id}/archive`);
      expect(archived.body.run.status).toBe('archived');
    });

    it('updates a run and keeps the banner on a published run', async () => {
      const { run } = await createPublishedRun();

      const updated = await adminRequest
        .patch(`/api/runs/${run.id}`)
        .send({ title: 'New title', capacity: null });
      expect(updated.status).toBe(200);
      expect(updated.body.run).toMatchObject({
        title: 'New title',
        capacity: null,
        spotsLeft: null,
      });

      const removedBanner = await adminRequest
        .patch(`/api/runs/${run.id}`)
        .send({ bannerMediaId: null });
      expect(removedBanner.status).toBe(422);
    });

    it('lets a draft lose its banner', async () => {
      const bannerMediaId = await createReadyMedia('weekly-run-banner');
      const created = await adminRequest.post('/api/runs').send({ ...baseRunBody, bannerMediaId });
      const updated = await adminRequest
        .patch(`/api/runs/${created.body.run.id}`)
        .send({ bannerMediaId: null });
      expect(updated.status).toBe(200);
      expect(updated.body.run.banner).toBeNull();
    });

    it('answers 404 for a run that does not exist', async () => {
      const response = await adminRequest.get(`/api/runs/${randomUUID()}`);
      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('RUN_NOT_FOUND');
      expect(
        (await adminRequest.patch(`/api/runs/${randomUUID()}`).send({ title: 'x' })).status,
      ).toBe(404);
    });

    it('rejects an id that is not a UUID', async () => {
      const response = await adminRequest.get('/api/runs/not-a-uuid');
      expect(response.status).toBe(422);
    });

    it('lists runs by status and timeframe', async () => {
      await adminRequest.post('/api/runs').send(baseRunBody);
      await adminRequest
        .post('/api/runs')
        .send({ ...baseRunBody, title: 'Old run', runDate: '2026-12-01' });

      const upcoming = await adminRequest.get('/api/runs?timeframe=upcoming');
      expect(listTitles(upcoming.body as Parameters<typeof listTitles>[0])).toEqual([
        'Sunday Long Run',
      ]);

      const past = await adminRequest.get('/api/runs?timeframe=past');
      expect(listTitles(past.body as Parameters<typeof listTitles>[0])).toEqual(['Old run']);

      const drafts = await adminRequest.get('/api/runs?status=draft');
      expect(drafts.body.totalCount).toBe(2);
      expect((await adminRequest.get('/api/runs?status=published')).body.totalCount).toBe(0);
    });

    it('duplicates a run as a draft one week later', async () => {
      const { run, bannerMediaId } = await createPublishedRun();
      const response = await adminRequest.post(`/api/runs/${run.id}/duplicate`);
      expect(response.status).toBe(201);
      expect(response.body.run).toMatchObject({
        status: 'draft',
        runDate: '2026-12-27',
        title: 'Sunday Long Run',
        capacity: 2,
        registeredCount: 0,
      });
      expect(response.body.run.banner.mediaAssetId).toBe(bannerMediaId);
    });

    it('blocks deleting media that a run uses and names the run', async () => {
      const { bannerMediaId } = await createPublishedRun();
      const response = await adminRequest.delete(`/api/media-assets/${bannerMediaId}`);
      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('MEDIA_ASSET_IN_USE');
      expect(response.body.error.message).toContain('Sunday Long Run');
    });
  });

  describe('public pages', () => {
    it('shows no run when nothing is published', async () => {
      await adminRequest.post('/api/runs').send(baseRunBody);
      const response = await request(fixture.application).get('/api/public/weekly-run');
      expect(response.status).toBe(200);
      expect(response.body.run).toBeNull();
    });

    it('shows the earliest upcoming published run', async () => {
      await createPublishedRun({ title: 'Later run', runDate: '2026-12-27' });
      await createPublishedRun({ title: 'Sooner run', runDate: '2026-12-21' });
      await createPublishedRun({ title: 'Past run', runDate: '2026-12-01' });

      const response = await request(fixture.application).get('/api/public/weekly-run');
      expect(response.body.run.title).toBe('Sooner run');
    });

    it('lists only published runs, newest first', async () => {
      await createPublishedRun({ title: 'Past run', runDate: '2026-12-01' });
      await createPublishedRun();
      await adminRequest.post('/api/runs').send({ ...baseRunBody, title: 'Hidden draft' });

      const response = await request(fixture.application).get('/api/public/runs');
      expect(listTitles(response.body as Parameters<typeof listTitles>[0])).toEqual([
        'Sunday Long Run',
        'Past run',
      ]);
      expect(response.body.totalCount).toBe(2);
    });
  });

  describe('registering', () => {
    it('registers a runner and does not repeat the number back', async () => {
      const { run } = await createPublishedRun();
      const response = await submitRegistration(run.id, registrationBody('08123456789'));

      expect(response.status).toBe(201);
      expect(response.body.wasAlreadyRegistered).toBe(false);
      expect(response.body.registration).toMatchObject({ fullName: 'Dina', distance: '5K' });
      expect(JSON.stringify(response.body)).not.toContain('8123456789');

      const publicRun = await request(fixture.application).get('/api/public/weekly-run');
      expect(publicRun.body.run).toMatchObject({ registeredCount: 1, spotsLeft: 1 });
      expect(JSON.stringify(publicRun.body)).not.toContain('Dina');
    });

    it('returns the existing registration for the same number', async () => {
      const { run } = await createPublishedRun();
      const first = await submitRegistration(run.id, registrationBody('08123456789'));
      const second = await submitRegistration(run.id, registrationBody('+628123456789'));

      expect(second.status).toBe(200);
      expect(second.body.wasAlreadyRegistered).toBe(true);
      expect(second.body.registration.id).toBe(first.body.registration.id);
    });

    it('recognizes the same email even with another number or upper case letters', async () => {
      const { run } = await createPublishedRun();
      const first = await submitRegistration(
        run.id,
        registrationBody('08123456789', { email: 'Dina@Example.test' }),
      );
      const second = await submitRegistration(
        run.id,
        registrationBody('08123456780', { email: ' dina@example.TEST ' }),
      );

      expect(first.status).toBe(201);
      expect(second.status).toBe(200);
      expect(second.body.wasAlreadyRegistered).toBe(true);
      expect(second.body.registration.id).toBe(first.body.registration.id);
      const all = await adminRequest.get(`/api/runs/${run.id}/registrations`);
      expect(all.body.totalCount).toBe(1);
      expect(all.body.registrations[0].email).toBe('dina@example.test');
    });

    it('needs a valid email', async () => {
      const { run } = await createPublishedRun();
      const bodyWithoutEmail: Record<string, unknown> = registrationBody('08123456789');
      delete bodyWithoutEmail['email'];
      expect((await submitRegistration(run.id, bodyWithoutEmail)).status).toBe(422);
      expect(
        (await submitRegistration(run.id, registrationBody('08123456789', { email: 'nope' })))
          .status,
      ).toBe(422);
    });

    it('accepts a WhatsApp number from another country and refuses an invalid one', async () => {
      const { run } = await createPublishedRun();
      const abroad = await submitRegistration(run.id, registrationBody('+65 9123 4567'));
      expect(abroad.status).toBe(201);
      const all = await adminRequest.get(`/api/runs/${run.id}/registrations`);
      expect(all.body.registrations[0].whatsappNumber).toBe('+6591234567');
      const invalid = await submitRegistration(run.id, registrationBody('+65 12'));
      expect(invalid.status).toBe(422);
    });

    it('closes when the run is full, but still recognizes a registered number', async () => {
      const { run } = await createPublishedRun();
      await submitRegistration(run.id, registrationBody('08123456781'));
      await submitRegistration(run.id, registrationBody('08123456782'));

      const third = await submitRegistration(run.id, registrationBody('08123456783'));
      expect(third.status).toBe(409);
      expect(third.body.error.code).toBe('RUN_FULL');

      const again = await submitRegistration(run.id, registrationBody('08123456781'));
      expect(again.status).toBe(200);

      const publicRun = await request(fixture.application).get('/api/public/weekly-run');
      expect(publicRun.body.run.registrationState).toBe('full');
    });

    it('never gives the last spot twice when two people send at once', async () => {
      const { run } = await createPublishedRun({ capacity: 1 });
      const results = await Promise.all([
        submitRegistration(run.id, registrationBody('08123456781')),
        submitRegistration(run.id, registrationBody('08123456782')),
      ]);
      expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
    });

    it('closes after the start time', async () => {
      const { run } = await createPublishedRun({ runDate: '2026-12-17', kumpulTime: '06:00' });
      const response = await submitRegistration(run.id, registrationBody('08123456789'));
      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('REGISTRATION_CLOSED');
    });

    it('closes when an admin closes it and reopens it again', async () => {
      const { run } = await createPublishedRun();
      await adminRequest.patch(`/api/runs/${run.id}`).send({ registrationOpen: false });

      const closed = await submitRegistration(run.id, registrationBody('08123456789'));
      expect(closed.status).toBe(409);
      expect(closed.body.error.code).toBe('REGISTRATION_CLOSED');

      await adminRequest.patch(`/api/runs/${run.id}`).send({ registrationOpen: true });
      expect((await submitRegistration(run.id, registrationBody('08123456789'))).status).toBe(201);
    });

    it('opens again when an admin raises the capacity', async () => {
      const { run } = await createPublishedRun({ capacity: 1 });
      await submitRegistration(run.id, registrationBody('08123456781'));
      expect((await submitRegistration(run.id, registrationBody('08123456782'))).status).toBe(409);

      await adminRequest.patch(`/api/runs/${run.id}`).send({ capacity: 5 });
      expect((await submitRegistration(run.id, registrationBody('08123456782'))).status).toBe(201);
    });

    it('does not accept registrations for drafts or unknown runs', async () => {
      const draft = await adminRequest.post('/api/runs').send(baseRunBody);
      expect(
        (await submitRegistration(draft.body.run.id, registrationBody('08123456789'))).status,
      ).toBe(404);
      expect((await submitRegistration(randomUUID(), registrationBody('08123456789'))).status).toBe(
        404,
      );
    });

    it('checks the choices against the options of the run', async () => {
      const { run } = await createPublishedRun();
      const badDistance = await submitRegistration(
        run.id,
        registrationBody('08123456789', { distance: '42K' }),
      );
      expect(badDistance.status).toBe(422);
      const missingPace = await submitRegistration(
        run.id,
        registrationBody('08123456789', { paceGroup: undefined }),
      );
      expect(missingPace.status).toBe(422);
    });

    it('skips the choices when the run offers none', async () => {
      const { run } = await createPublishedRun({ distanceOptions: [], paceGroups: [] });
      const response = await submitRegistration(
        run.id,
        registrationBody('08123456789', { distance: '5K', paceGroup: 'Easy' }),
      );
      expect(response.status).toBe(201);
      expect(response.body.registration.distance).toBeNull();
    });

    it('rejects an invalid WhatsApp number', async () => {
      const { run } = await createPublishedRun();
      const response = await submitRegistration(run.id, registrationBody('12345'));
      expect(response.status).toBe(422);
    });

    it('needs the CSRF header', async () => {
      const { run } = await createPublishedRun();
      const response = await request(fixture.application)
        .post(`/api/public/runs/${run.id}/registrations`)
        .send(registrationBody('08123456789'));
      expect(response.status).toBe(403);
    });
  });

  describe('admin registrations', () => {
    async function registerThree(runId: string) {
      await submitRegistration(
        runId,
        registrationBody('08123456781', { fullName: 'Ayu', isFirstTime: true }),
      );
      await submitRegistration(runId, registrationBody('08123456782', { fullName: 'Budi_100%' }));
      return submitRegistration(runId, registrationBody('08123456783')); // full: rejected
    }

    it('lists, searches and filters registrations', async () => {
      const { run } = await createPublishedRun({ capacity: 5 });
      await registerThree(run.id);
      await submitRegistration(
        run.id,
        registrationBody('08123456784', { fullName: 'Citra', isFirstTime: true }),
      );

      const all = await adminRequest.get(`/api/runs/${run.id}/registrations`);
      expect(all.body.totalCount).toBe(4);
      expect(all.body.registrations[0].whatsappNumber).toMatch(/^\+628/);

      const search = await adminRequest.get(`/api/runs/${run.id}/registrations?search=ayu`);
      expect(listNames(search.body as Parameters<typeof listNames>[0])).toEqual(['Ayu']);

      const percentSearch = await adminRequest.get(
        `/api/runs/${run.id}/registrations?search=100%25`,
      );
      expect(percentSearch.body.totalCount).toBe(1);

      const firstTimers = await adminRequest.get(
        `/api/runs/${run.id}/registrations?runnerType=first-timers`,
      );
      expect(firstTimers.body.totalCount).toBe(2);
      const returning = await adminRequest.get(
        `/api/runs/${run.id}/registrations?runnerType=returning`,
      );
      expect(returning.body.totalCount).toBe(2);
    });

    it('exports a CSV with only registered runners', async () => {
      const { run } = await createPublishedRun({ capacity: 5 });
      const first = await submitRegistration(
        run.id,
        registrationBody('08123456781', { fullName: 'Ayu' }),
      );
      await submitRegistration(run.id, registrationBody('08123456782', { fullName: 'Budi' }));
      await adminRequest
        .patch(`/api/runs/${run.id}/registrations/${first.body.registration.id}`)
        .send({ status: 'cancelled' });

      const response = await adminRequest.get(`/api/runs/${run.id}/registrations/export`);
      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toContain(
        'registrations-sunday-long-run-2026-12-20.csv',
      );
      expect(response.text).toContain('Budi');
      expect(response.text).not.toContain('Ayu');
    });

    it('frees the spot when cancelled and lets the runner come back', async () => {
      const { run } = await createPublishedRun({ capacity: 1 });
      const first = await submitRegistration(run.id, registrationBody('08123456781'));

      const cancelled = await adminRequest
        .patch(`/api/runs/${run.id}/registrations/${first.body.registration.id}`)
        .send({ status: 'cancelled' });
      expect(cancelled.body.registration.status).toBe('cancelled');

      const other = await submitRegistration(run.id, registrationBody('08123456782'));
      expect(other.status).toBe(201);

      const full = await submitRegistration(run.id, registrationBody('08123456781'));
      expect(full.status).toBe(409);

      await adminRequest
        .patch(`/api/runs/${run.id}/registrations/${other.body.registration.id}`)
        .send({ status: 'cancelled' });
      const reactivated = await submitRegistration(run.id, registrationBody('08123456781'));
      expect(reactivated.status).toBe(201);
      expect(reactivated.body.registration.id).toBe(first.body.registration.id);
    });

    it('deletes a registration', async () => {
      const { run } = await createPublishedRun();
      const first = await submitRegistration(run.id, registrationBody('08123456781'));
      const deleted = await adminRequest.delete(
        `/api/runs/${run.id}/registrations/${first.body.registration.id}`,
      );
      expect(deleted.status).toBe(204);

      const list = await adminRequest.get(`/api/runs/${run.id}/registrations`);
      expect(list.body.totalCount).toBe(0);
    });

    it('answers 404 for unknown runs and registrations', async () => {
      const { run } = await createPublishedRun();
      expect((await adminRequest.get(`/api/runs/${randomUUID()}/registrations`)).status).toBe(404);
      expect(
        (await adminRequest.get(`/api/runs/${randomUUID()}/registrations/export`)).status,
      ).toBe(404);
      const missing = await adminRequest.delete(
        `/api/runs/${run.id}/registrations/${randomUUID()}`,
      );
      expect(missing.status).toBe(404);
      expect(missing.body.error.code).toBe('REGISTRATION_NOT_FOUND');
    });
  });
});
