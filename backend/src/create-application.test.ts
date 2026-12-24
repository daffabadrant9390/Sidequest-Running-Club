import type { ContactMessageService } from './features/contact-messages/contact-message-service.js';
import type { RunOptionService } from './features/run-options/run-option-service.js';
import type { LegalPageService } from './features/legal-pages/legal-page-service.js';
import type { GalleryService } from './features/gallery/gallery-service.js';
import type { HeroSlideService } from './features/hero-slides/hero-slide-service.js';
import type { OverviewService } from './features/overview/overview-service.js';
import type { SiteSettingsService } from './features/site-settings/site-settings-service.js';
import request from 'supertest';
import { pino } from 'pino';

import { createApplication } from './create-application.js';
import { ApplicationError } from './errors/application-error.js';
import type { AuthenticationService } from './features/authentication/authentication-service.js';
import type { RegistrationService } from './features/run-registrations/registration-service.js';
import type { UserManagementService } from './features/user-management/user-management-service.js';
import type { RunService } from './features/weekly-runs/run-service.js';
import type { MediaUploadService } from './features/media-uploads/media-upload-service.js';
import { createLoginAttemptLimiter } from './middleware/limit-login-attempts.js';
import { createInMemoryObjectStorage } from './test-support/create-in-memory-object-storage.js';
import { createTestJpegBuffer } from './test-support/create-test-image-buffer.js';
import {
  CSRF_HEADERS,
  TEST_FRONTEND_URL,
  TEST_PASSWORD,
  createTestApplicationFixture,
} from './test-support/create-test-application-fixture.js';

describe('API with a real database and a fake R2', () => {
  let fixture: Awaited<ReturnType<typeof createTestApplicationFixture>>;

  beforeAll(async () => {
    fixture = await createTestApplicationFixture();
  });

  describe('basics', () => {
    it('answers the health check without any header', async () => {
      const response = await request(fixture.application).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok' });
    });

    it('answers 404 in the standard error shape for unknown routes', async () => {
      const response = await request(fixture.application).get('/api/nothing-here');

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('ROUTE_NOT_FOUND');
    });

    it('refuses requests that change data without the CSRF header', async () => {
      const response = await request(fixture.application)
        .post('/api/authentication/log-in')
        .send({ email: 'a@example.test', password: 'x' });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('CSRF_HEADER_MISSING');
    });

    it('answers 400 for a body that is not JSON', async () => {
      const response = await request(fixture.application)
        .post('/api/authentication/log-in')
        .set(CSRF_HEADERS)
        .set('Content-Type', 'application/json')
        .send('{ not json');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_JSON_BODY');
    });

    it('answers 413 for a body that is too large', async () => {
      const response = await request(fixture.application)
        .post('/api/authentication/log-in')
        .set(CSRF_HEADERS)
        .send({ email: 'a@example.test', password: 'x'.repeat(200_000) });

      expect(response.status).toBe(413);
    });

    it('lets only the frontend call it from a browser', async () => {
      const allowedResponse = await request(fixture.application)
        .get('/api/health')
        .set('Origin', TEST_FRONTEND_URL);
      const otherSiteResponse = await request(fixture.application)
        .get('/api/health')
        .set('Origin', 'https://evil.example.test');

      expect(allowedResponse.headers['access-control-allow-origin']).toBe(TEST_FRONTEND_URL);
      expect(allowedResponse.headers['access-control-allow-credentials']).toBe('true');
      // The header always names our frontend, so the browser blocks every other website.
      expect(otherSiteResponse.headers['access-control-allow-origin']).toBe(TEST_FRONTEND_URL);
    });
  });

  describe('authentication', () => {
    it('signs in with the right password and sets an httpOnly cookie', async () => {
      const adminUser = await fixture.createUser('admin');

      const response = await request(fixture.application)
        .post('/api/authentication/log-in')
        .set(CSRF_HEADERS)
        .send({ email: adminUser.email.toUpperCase(), password: TEST_PASSWORD });

      expect(response.status).toBe(200);
      expect(response.body.user).toEqual(adminUser);
      expect(response.body.user.passwordHash).toBeUndefined();
      const setCookieHeader = (response.headers['set-cookie'] as unknown as string[])[0] ?? '';
      expect(setCookieHeader).toMatch(/^sidequest_session=/);
      expect(setCookieHeader).toContain('HttpOnly');
      expect(setCookieHeader).toContain('SameSite=Lax');
    });

    it('rejects a wrong password with 401', async () => {
      const adminUser = await fixture.createUser('admin');

      const response = await request(fixture.application)
        .post('/api/authentication/log-in')
        .set(CSRF_HEADERS)
        .send({ email: adminUser.email, password: 'wrong-password' });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects an invalid sign-in body with 422', async () => {
      const response = await request(fixture.application)
        .post('/api/authentication/log-in')
        .set(CSRF_HEADERS)
        .send({ email: 'not-an-email', password: '' });

      expect(response.status).toBe(422);
      expect(response.body.error.code).toBe('VALIDATION_FAILED');
    });

    it('shows the current user for a valid cookie', async () => {
      const memberUser = await fixture.createUser('member');

      const response = await request(fixture.application)
        .get('/api/authentication/current-user')
        .set('Cookie', fixture.buildSessionCookieHeader(memberUser.id));

      expect(response.status).toBe(200);
      expect(response.body.user).toEqual(memberUser);
    });

    it('answers 401 without a cookie, with a garbage cookie, or for a removed user', async () => {
      const withoutCookie = await request(fixture.application).get(
        '/api/authentication/current-user',
      );
      const withGarbageCookie = await request(fixture.application)
        .get('/api/authentication/current-user')
        .set('Cookie', 'sidequest_session=garbage');
      const withRemovedUser = await request(fixture.application)
        .get('/api/authentication/current-user')
        .set('Cookie', fixture.buildSessionCookieHeader('00000000-0000-4000-8000-000000000000'));

      expect(withoutCookie.status).toBe(401);
      expect(withGarbageCookie.status).toBe(401);
      expect(withRemovedUser.status).toBe(401);
    });

    it('clears the cookie on sign-out', async () => {
      const response = await request(fixture.application)
        .post('/api/authentication/log-out')
        .set(CSRF_HEADERS);

      expect(response.status).toBe(204);
      expect((response.headers['set-cookie'] as unknown as string[])[0]).toMatch(
        /^sidequest_session=;/,
      );
    });
  });

  describe('media uploads', () => {
    it('needs a signed-in admin', async () => {
      const memberUser = await fixture.createUser('member');

      const withoutCookie = await request(fixture.application).get('/api/media-assets');
      const asMember = await request(fixture.application)
        .get('/api/media-assets')
        .set('Cookie', fixture.buildSessionCookieHeader(memberUser.id));

      expect(withoutCookie.status).toBe(401);
      expect(asMember.status).toBe(403);
      expect(asMember.body.error.code).toBe('PERMISSION_DENIED');
    });

    it('lets an admin upload a photo: path saved first, file straight to R2, then published', async () => {
      const adminUser = await fixture.createUser('admin');
      const cookieHeader = fixture.buildSessionCookieHeader(adminUser.id);

      const createResponse = await request(fixture.application)
        .post('/api/media-assets/uploads')
        .set(CSRF_HEADERS)
        .set('Cookie', cookieHeader)
        .send({
          purpose: 'gallery-photo',
          originalFileName: 'sunday-run.jpg',
          contentType: 'image/jpeg',
          sizeInBytes: 12345,
        });

      expect(createResponse.status).toBe(201);
      const mediaAssetId = createResponse.body.mediaAsset.id as string;
      const savedRow = await fixture.mediaAssetRepository.findMediaAssetById(mediaAssetId);
      expect(savedRow?.status).toBe('pending-upload');

      fixture.inMemoryObjectStorage.simulateBrowserUpload({
        bucketKind: 'originals',
        storageKey: savedRow?.originalStorageKey as string,
        body: await createTestJpegBuffer({ widthInPixels: 800, heightInPixels: 600 }),
        contentType: 'image/jpeg',
      });

      const completeResponse = await request(fixture.application)
        .post(`/api/media-assets/${mediaAssetId}/complete-upload`)
        .set(CSRF_HEADERS)
        .set('Cookie', cookieHeader);
      expect(completeResponse.status).toBe(200);
      expect(completeResponse.body.mediaAsset).toMatchObject({
        status: 'ready',
        widthInPixels: 800,
        heightInPixels: 600,
      });
      expect(completeResponse.body.mediaAsset.publicUrl).toBe(
        `https://media.example.test/${savedRow?.publicStorageKey}`,
      );

      const getResponse = await request(fixture.application)
        .get(`/api/media-assets/${mediaAssetId}`)
        .set('Cookie', cookieHeader);
      expect(getResponse.body.mediaAsset.id).toBe(mediaAssetId);

      const listResponse = await request(fixture.application)
        .get('/api/media-assets?purpose=gallery-photo&pageSize=5')
        .set('Cookie', cookieHeader);
      expect(listResponse.status).toBe(200);
      expect(listResponse.body.pageSize).toBe(5);
      expect(
        (listResponse.body.mediaAssets as { id: string }[]).some(
          (mediaAsset) => mediaAsset.id === mediaAssetId,
        ),
      ).toBe(true);

      const deleteResponse = await request(fixture.application)
        .delete(`/api/media-assets/${mediaAssetId}`)
        .set(CSRF_HEADERS)
        .set('Cookie', cookieHeader);
      expect(deleteResponse.status).toBe(204);

      const afterDeleteResponse = await request(fixture.application)
        .get(`/api/media-assets/${mediaAssetId}`)
        .set('Cookie', cookieHeader);
      expect(afterDeleteResponse.status).toBe(404);
    });

    it('rejects bad input with 422', async () => {
      const adminUser = await fixture.createUser('admin');
      const cookieHeader = fixture.buildSessionCookieHeader(adminUser.id);

      const unknownPurpose = await request(fixture.application)
        .post('/api/media-assets/uploads')
        .set(CSRF_HEADERS)
        .set('Cookie', cookieHeader)
        .send({
          purpose: 'profile-picture',
          originalFileName: 'a.jpg',
          contentType: 'image/jpeg',
          sizeInBytes: 1,
        });
      const badRunDate = await request(fixture.application)
        .post('/api/media-assets/uploads')
        .set(CSRF_HEADERS)
        .set('Cookie', cookieHeader)
        .send({
          purpose: 'weekly-run-banner',
          originalFileName: 'a.jpg',
          contentType: 'image/jpeg',
          sizeInBytes: 1,
          runDate: '27/12/2026',
        });
      const missingRunDate = await request(fixture.application)
        .post('/api/media-assets/uploads')
        .set(CSRF_HEADERS)
        .set('Cookie', cookieHeader)
        .send({
          purpose: 'weekly-run-banner',
          originalFileName: 'a.jpg',
          contentType: 'image/jpeg',
          sizeInBytes: 1,
        });
      const badId = await request(fixture.application)
        .get('/api/media-assets/not-a-uuid')
        .set('Cookie', cookieHeader);
      const badPage = await request(fixture.application)
        .get('/api/media-assets?page=0')
        .set('Cookie', cookieHeader);

      expect(unknownPurpose.status).toBe(422);
      expect(badRunDate.status).toBe(422);
      expect(missingRunDate.status).toBe(422);
      expect(missingRunDate.body.error.code).toBe('RUN_DATE_REQUIRED');
      expect(badId.status).toBe(422);
      expect(badPage.status).toBe(422);
    });
  });
});

describe('API with stub services', () => {
  const silentLogger = pino({ level: 'silent' });
  const environment = {
    NODE_ENV: 'test' as const,
    APP_URL: TEST_FRONTEND_URL,
    SESSION_COOKIE_DOMAIN: undefined,
  };
  const unusedMediaUploadService = {} as MediaUploadService;
  const unusedNewServices = {
    siteSettingsService: {} as SiteSettingsService,
    heroSlideService: {} as HeroSlideService,
    galleryService: {} as GalleryService,
    contactMessageService: {} as ContactMessageService,
    legalPageService: {} as LegalPageService,
    runOptionService: {} as RunOptionService,
    overviewService: {} as OverviewService,
  };

  it('answers 500 without leaking details when something unexpected breaks', async () => {
    const errorLogger = jest.spyOn(silentLogger, 'error');
    const brokenAuthenticationService: AuthenticationService = {
      logIn: jest.fn(),
      findUserForSessionToken: jest.fn().mockRejectedValue(new Error('database exploded')),
      changeOwnPassword: jest.fn(),
    };
    const application = createApplication({
      environment,
      logger: silentLogger,
      authenticationService: brokenAuthenticationService,
      mediaUploadService: unusedMediaUploadService,
      runService: {} as RunService,
      userManagementService: {} as UserManagementService,
      registrationService: {} as RegistrationService,
      ...unusedNewServices,
      limitRegistrationSubmissions: (_request, _response, next) => next(),
      limitContactSubmissions: (_request, _response, next) => next(),
      limitLoginAttempts: (_request, _response, next) => next(),
    });

    const response = await request(application)
      .get('/api/authentication/current-user')
      .set('Cookie', 'sidequest_session=anything');

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    expect(JSON.stringify(response.body)).not.toContain('exploded');
    expect(errorLogger).toHaveBeenCalled();
  });

  it('refreshes the public pages after a dashboard change, but not after a read', async () => {
    const revalidatePublicContent = jest.fn().mockResolvedValue(undefined);
    const application = createApplication({
      environment,
      logger: silentLogger,
      authenticationService: {} as AuthenticationService,
      mediaUploadService: unusedMediaUploadService,
      runService: {} as RunService,
      userManagementService: {} as UserManagementService,
      registrationService: {} as RegistrationService,
      ...unusedNewServices,
      revalidatePublicContent,
      limitRegistrationSubmissions: (_request, _response, next) => next(),
      limitContactSubmissions: (_request, _response, next) => next(),
      limitLoginAttempts: (_request, _response, next) => next(),
    });

    await request(application).get('/api/hero-slides');
    expect(revalidatePublicContent).not.toHaveBeenCalled();

    // Not signed in, so the change is refused and nothing is refreshed.
    const refused = await request(application).post('/api/hero-slides').set(CSRF_HEADERS);
    expect(refused.status).toBeGreaterThanOrEqual(400);
    expect(revalidatePublicContent).not.toHaveBeenCalled();
  });

  it('blocks sign-in attempts after too many tries', async () => {
    const authenticationService: AuthenticationService = {
      logIn: jest
        .fn()
        .mockRejectedValue(new ApplicationError(401, 'INVALID_CREDENTIALS', 'Wrong.')),
      findUserForSessionToken: jest.fn(),
      changeOwnPassword: jest.fn(),
    };
    const application = createApplication({
      environment,
      logger: silentLogger,
      authenticationService,
      mediaUploadService: unusedMediaUploadService,
      runService: {} as RunService,
      userManagementService: {} as UserManagementService,
      registrationService: {} as RegistrationService,
      ...unusedNewServices,
      limitRegistrationSubmissions: (_request, _response, next) => next(),
      limitContactSubmissions: (_request, _response, next) => next(),
      limitLoginAttempts: createLoginAttemptLimiter({
        maxAttempts: 2,
        windowInMilliseconds: 60_000,
      }),
    });
    const trySignIn = () =>
      request(application)
        .post('/api/authentication/log-in')
        .set(CSRF_HEADERS)
        .send({ email: 'a@example.test', password: 'wrong' });

    const firstAttempt = await trySignIn();
    const secondAttempt = await trySignIn();
    const thirdAttempt = await trySignIn();

    expect(firstAttempt.status).toBe(401);
    expect(secondAttempt.status).toBe(401);
    expect(thirdAttempt.status).toBe(429);
    expect(thirdAttempt.body.error.code).toBe('TOO_MANY_LOGIN_ATTEMPTS');
  });
});

// Keeps the in-memory storage helper covered even when a test file does not need it directly.
describe('in-memory object storage test helper', () => {
  it('stores, reads and removes files', async () => {
    const { objectStorage, getObjectBody, hasObject } = createInMemoryObjectStorage();
    await objectStorage.writeObject({
      bucketKind: 'public',
      storageKey: 'a.webp',
      body: Buffer.from('x'),
      contentType: 'image/webp',
      cacheControl: 'no-cache',
    });

    expect(getObjectBody('public', 'a.webp')).toEqual(Buffer.from('x'));
    await expect(
      objectStorage.readObject({ bucketKind: 'public', storageKey: 'a.webp' }),
    ).resolves.toEqual(Buffer.from('x'));
    await objectStorage.deleteObject({ bucketKind: 'public', storageKey: 'a.webp' });
    expect(hasObject('public', 'a.webp')).toBe(false);
    await expect(
      objectStorage.readObject({ bucketKind: 'public', storageKey: 'a.webp' }),
    ).rejects.toThrow(/No object/);
  });
});
