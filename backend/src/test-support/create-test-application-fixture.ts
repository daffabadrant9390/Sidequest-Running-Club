import type { Express } from 'express';
import { pino } from 'pino';

import { createInMemoryTestDatabase } from '../database/create-in-memory-test-database.js';
import {
  contactMessages,
  galleryItems,
  heroSlides,
  legalPageSections,
  legalPages,
  mediaAssets,
  registrations,
  runDistanceOptions,
  runPaceOptions,
  runs,
  siteSettings,
  users,
} from '../database/schema.js';
import { createApplication } from '../create-application.js';
import { createAuthenticationService } from '../features/authentication/authentication-service.js';
import type {
  AuthenticatedUser,
  UserRole,
} from '../features/authentication/authentication-types.js';
import { argon2PasswordHasher } from '../features/authentication/password-hasher.js';
import { SESSION_COOKIE_NAME } from '../features/authentication/session-cookie.js';
import {
  SESSION_LIFETIME_IN_MILLISECONDS,
  createSessionToken,
} from '../features/authentication/session-token.js';
import { createUserRepository } from '../features/authentication/user-repository.js';
import { optimizeImageWithSharp } from '../features/media-uploads/image-optimizer.js';
import { createMediaAssetRepository } from '../features/media-uploads/media-asset-repository.js';
import { createMediaUploadService } from '../features/media-uploads/media-upload-service.js';
import { createContactMessageRepository } from '../features/contact-messages/contact-message-repository.js';
import { createContactMessageService } from '../features/contact-messages/contact-message-service.js';
import { createGalleryRepository } from '../features/gallery/gallery-repository.js';
import { createGalleryService } from '../features/gallery/gallery-service.js';
import { createHeroSlideRepository } from '../features/hero-slides/hero-slide-repository.js';
import { createHeroSlideService } from '../features/hero-slides/hero-slide-service.js';
import { createRunOptionRepository } from '../features/run-options/run-option-repository.js';
import { createRunOptionService } from '../features/run-options/run-option-service.js';
import { createLegalPageRepository } from '../features/legal-pages/legal-page-repository.js';
import { createLegalPageService } from '../features/legal-pages/legal-page-service.js';
import { createOverviewService } from '../features/overview/overview-service.js';
import { createSiteSettingsRepository } from '../features/site-settings/site-settings-repository.js';
import { createSiteSettingsService } from '../features/site-settings/site-settings-service.js';
import { createRegistrationRepository } from '../features/run-registrations/registration-repository.js';
import { createRegistrationService } from '../features/run-registrations/registration-service.js';
import { createRunRepository } from '../features/weekly-runs/run-repository.js';
import { createUserManagementService } from '../features/user-management/user-management-service.js';
import { createRunService } from '../features/weekly-runs/run-service.js';
import { createLoginAttemptLimiter } from '../middleware/limit-login-attempts.js';
import { createRequestLimiter } from '../middleware/limit-requests.js';
import { createInMemoryObjectStorage } from './create-in-memory-object-storage.js';

export const TEST_AUTH_SECRET = 'test-secret-that-is-at-least-thirty-two-characters';
export const TEST_FRONTEND_URL = 'https://app.example.test';
export const TEST_PUBLIC_MEDIA_URL = 'https://media.example.test';
export const TEST_PASSWORD = 'correct-horse-battery-staple';
export const CSRF_HEADERS = { 'X-CSRF-Protection': '1' };
export const TEST_NOW_EPOCH_MS = Date.UTC(2026, 11, 17, 10, 0, 0);

/**
 * The whole API wired to a throwaway in-memory Postgres and a fake R2.
 * Nothing here touches Neon, Cloudflare or the internet.
 */
export async function createTestApplicationFixture() {
  const database = await createInMemoryTestDatabase();
  const userRepository = createUserRepository(database);
  const inMemoryObjectStorage = createInMemoryObjectStorage();

  const authenticationService = createAuthenticationService({
    userRepository,
    passwordHasher: argon2PasswordHasher,
    authSecret: TEST_AUTH_SECRET,
    getCurrentEpochMs: () => TEST_NOW_EPOCH_MS,
  });
  const mediaAssetRepository = createMediaAssetRepository(database);
  const runRepository = createRunRepository(database);
  const heroSlideRepository = createHeroSlideRepository(database);
  const galleryRepository = createGalleryRepository(database);
  const mediaUploadService = createMediaUploadService({
    mediaAssetRepository,
    objectStorage: inMemoryObjectStorage.objectStorage,
    optimizeImage: optimizeImageWithSharp,
    publicMediaBaseUrl: TEST_PUBLIC_MEDIA_URL,
    describeMediaUsages: async (mediaAssetId) => [
      ...(await runRepository.findRunsUsingMediaAsset(mediaAssetId)).map(
        (usingRun) => `weekly run "${usingRun.title}"`,
      ),
      ...(await heroSlideRepository.findSlidesUsingMediaAsset(mediaAssetId)).map(
        (usingSlide) => `hero slide "${usingSlide.headline}"`,
      ),
      ...(await galleryRepository.findItemsUsingMediaAsset(mediaAssetId)).map(
        () => 'a gallery item',
      ),
    ],
  });
  const runService = createRunService({
    runRepository,
    mediaAssetRepository,
    publicMediaBaseUrl: TEST_PUBLIC_MEDIA_URL,
    getCurrentEpochMs: () => TEST_NOW_EPOCH_MS,
  });
  const userManagementService = createUserManagementService({
    userRepository,
    passwordHasher: argon2PasswordHasher,
  });
  const registrationRepository = createRegistrationRepository(database);
  const registrationService = createRegistrationService({
    registrationRepository,
    runRepository,
    getCurrentEpochMs: () => TEST_NOW_EPOCH_MS,
  });
  const heroSlideService = createHeroSlideService({
    heroSlideRepository,
    mediaAssetRepository,
    publicMediaBaseUrl: TEST_PUBLIC_MEDIA_URL,
  });
  const galleryService = createGalleryService({
    galleryRepository,
    mediaAssetRepository,
    publicMediaBaseUrl: TEST_PUBLIC_MEDIA_URL,
  });
  const contactMessageService = createContactMessageService({
    contactMessageRepository: createContactMessageRepository(database),
  });
  const legalPageService = createLegalPageService({
    legalPageRepository: createLegalPageRepository(database),
  });
  const runOptionService = createRunOptionService({
    runOptionRepository: createRunOptionRepository(database),
  });
  const siteSettingsService = createSiteSettingsService({
    siteSettingsRepository: createSiteSettingsRepository(database),
  });
  const overviewService = createOverviewService({
    runService,
    registrationRepository,
    contactMessageService,
    heroSlideService,
  });

  const application: Express = createApplication({
    environment: {
      NODE_ENV: 'test',
      APP_URL: TEST_FRONTEND_URL,
      SESSION_COOKIE_DOMAIN: undefined,
    },
    logger: pino({ level: 'silent' }),
    authenticationService,
    mediaUploadService,
    runService,
    userManagementService,
    registrationService,
    siteSettingsService,
    heroSlideService,
    galleryService,
    contactMessageService,
    legalPageService,
    runOptionService,
    overviewService,
    limitLoginAttempts: createLoginAttemptLimiter({
      maxAttempts: 1000,
      windowInMilliseconds: 60_000,
    }),
    limitRegistrationSubmissions: createRequestLimiter({
      maxRequests: 1000,
      windowInMilliseconds: 60_000,
      errorCode: 'TOO_MANY_REGISTRATION_ATTEMPTS',
      errorMessage: 'Too many registration attempts.',
    }),
    limitContactSubmissions: createRequestLimiter({
      maxRequests: 1000,
      windowInMilliseconds: 60_000,
      errorCode: 'TOO_MANY_MESSAGES',
      errorMessage: 'Too many messages.',
    }),
  });

  let createdUserCount = 0;

  return {
    application,
    database,
    userRepository,
    mediaAssetRepository,
    mediaUploadService,
    runService,
    userManagementService,
    registrationService,
    runRepository,
    registrationRepository,
    inMemoryObjectStorage,
    heroSlideService,
    galleryService,
    contactMessageService,
    legalPageService,
    runOptionService,

    async createUser(
      role: UserRole,
      options: { mustChangePassword?: boolean } = {},
    ): Promise<AuthenticatedUser> {
      createdUserCount += 1;
      const createdUser = await userRepository.createUser({
        email: `${role}-${createdUserCount}@example.test`,
        displayName: `Test ${role} ${createdUserCount}`,
        passwordHash: await argon2PasswordHasher.hashPassword(TEST_PASSWORD),
        role,
        mustChangePassword: options.mustChangePassword ?? false,
      });
      return {
        id: createdUser.id,
        email: createdUser.email,
        displayName: createdUser.displayName,
        phoneNumber: createdUser.phoneNumber,
        mustChangePassword: createdUser.mustChangePassword,
        role: createdUser.role,
      };
    },

    /** The Cookie header value of a signed-in browser, without going through the login route. */
    buildSessionCookieHeader(userId: string): string {
      const sessionToken = createSessionToken({
        userId,
        expiresAtEpochMs: TEST_NOW_EPOCH_MS + SESSION_LIFETIME_IN_MILLISECONDS,
        secret: TEST_AUTH_SECRET,
      });
      return `${SESSION_COOKIE_NAME}=${sessionToken}`;
    },

    async clearAllRows(): Promise<void> {
      await database.delete(legalPageSections);
      await database.delete(legalPages);
      await database.delete(contactMessages);
      await database.delete(siteSettings);
      await database.delete(heroSlides);
      await database.delete(galleryItems);
      await database.delete(registrations);
      await database.delete(runDistanceOptions);
      await database.delete(runPaceOptions);
      await database.delete(runs);
      await database.delete(mediaAssets);
      await database.delete(users);
    },
  };
}
