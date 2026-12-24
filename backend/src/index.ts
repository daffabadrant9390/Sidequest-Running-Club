// Entry point for Vercel. It builds the real services from environment variables and exports the
// Express app. For local development, `start-local-server.ts` imports this app and opens a port.
import type { Express } from 'express';

import { parseEnvironment } from './configuration/environment.js';
import { createDatabaseConnection } from './database/create-database-connection.js';
import { createApplication } from './create-application.js';
import { createAuthenticationService } from './features/authentication/authentication-service.js';
import { argon2PasswordHasher } from './features/authentication/password-hasher.js';
import { createUserRepository } from './features/authentication/user-repository.js';
import { optimizeImageWithSharp } from './features/media-uploads/image-optimizer.js';
import { createMediaAssetRepository } from './features/media-uploads/media-asset-repository.js';
import { createRegistrationRepository } from './features/run-registrations/registration-repository.js';
import { createRegistrationService } from './features/run-registrations/registration-service.js';
import { createUserManagementService } from './features/user-management/user-management-service.js';
import { createRunRepository } from './features/weekly-runs/run-repository.js';
import { createRunService } from './features/weekly-runs/run-service.js';
import { createMediaUploadService } from './features/media-uploads/media-upload-service.js';
import { createR2ObjectStorage } from './features/media-uploads/object-storage.js';
import { createContactMessageRepository } from './features/contact-messages/contact-message-repository.js';
import { createContactMessageService } from './features/contact-messages/contact-message-service.js';
import { createGalleryRepository } from './features/gallery/gallery-repository.js';
import { createGalleryService } from './features/gallery/gallery-service.js';
import { createHeroSlideRepository } from './features/hero-slides/hero-slide-repository.js';
import { createHeroSlideService } from './features/hero-slides/hero-slide-service.js';
import { createRunOptionRepository } from './features/run-options/run-option-repository.js';
import { createRunOptionService } from './features/run-options/run-option-service.js';
import { createLegalPageRepository } from './features/legal-pages/legal-page-repository.js';
import { createLegalPageService } from './features/legal-pages/legal-page-service.js';
import { createOverviewService } from './features/overview/overview-service.js';
import { createSiteSettingsRepository } from './features/site-settings/site-settings-repository.js';
import { createSiteSettingsService } from './features/site-settings/site-settings-service.js';
import { createPublicContentRevalidator } from './features/public-content/public-content-revalidate.js';
import { createLogger } from './logging/create-logger.js';
import { createLoginAttemptLimiter } from './middleware/limit-login-attempts.js';
import { createRequestLimiter } from './middleware/limit-requests.js';

const environment = parseEnvironment(process.env);
const logger = createLogger(environment.NODE_ENV === 'production' ? 'info' : 'debug');
const database = createDatabaseConnection(environment.DATABASE_URL);

const userRepository = createUserRepository(database);
const mediaAssetRepository = createMediaAssetRepository(database);
const runRepository = createRunRepository(database);
const heroSlideRepository = createHeroSlideRepository(database);
const galleryRepository = createGalleryRepository(database);
const registrationRepository = createRegistrationRepository(database);
const getCurrentEpochMs = Date.now;

const runService = createRunService({
  runRepository,
  mediaAssetRepository,
  publicMediaBaseUrl: environment.R2_PUBLIC_URL,
  getCurrentEpochMs,
});
const heroSlideService = createHeroSlideService({
  heroSlideRepository,
  mediaAssetRepository,
  publicMediaBaseUrl: environment.R2_PUBLIC_URL,
});
const galleryService = createGalleryService({
  galleryRepository,
  mediaAssetRepository,
  publicMediaBaseUrl: environment.R2_PUBLIC_URL,
});
const contactMessageService = createContactMessageService({
  contactMessageRepository: createContactMessageRepository(database),
});

const application: Express = createApplication({
  environment,
  logger,
  authenticationService: createAuthenticationService({
    userRepository,
    passwordHasher: argon2PasswordHasher,
    authSecret: environment.AUTH_SECRET,
    getCurrentEpochMs,
  }),
  mediaUploadService: createMediaUploadService({
    mediaAssetRepository,
    objectStorage: createR2ObjectStorage(environment),
    optimizeImage: optimizeImageWithSharp,
    publicMediaBaseUrl: environment.R2_PUBLIC_URL,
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
  }),
  runService,
  heroSlideService,
  galleryService,
  contactMessageService,
  runOptionService: createRunOptionService({
    runOptionRepository: createRunOptionRepository(database),
  }),
  legalPageService: createLegalPageService({
    legalPageRepository: createLegalPageRepository(database),
  }),
  siteSettingsService: createSiteSettingsService({
    siteSettingsRepository: createSiteSettingsRepository(database),
  }),
  revalidatePublicContent: createPublicContentRevalidator({
    frontendUrl: environment.APP_URL,
    secret: environment.REVALIDATE_SECRET,
    logger,
  }),
  overviewService: createOverviewService({
    runService,
    registrationRepository,
    contactMessageService,
    heroSlideService,
  }),
  userManagementService: createUserManagementService({
    userRepository,
    passwordHasher: argon2PasswordHasher,
  }),
  registrationService: createRegistrationService({
    registrationRepository,
    runRepository,
    getCurrentEpochMs,
  }),
  limitLoginAttempts: createLoginAttemptLimiter({
    maxAttempts: 10,
    windowInMilliseconds: 15 * 60 * 1000,
  }),
  limitRegistrationSubmissions: createRequestLimiter({
    maxRequests: 20,
    windowInMilliseconds: 60 * 60 * 1000,
    errorCode: 'TOO_MANY_REGISTRATION_ATTEMPTS',
    errorMessage: 'Too many registration attempts. Please try again in a while.',
  }),
  limitContactSubmissions: createRequestLimiter({
    maxRequests: 10,
    windowInMilliseconds: 60 * 60 * 1000,
    errorCode: 'TOO_MANY_MESSAGES',
    errorMessage: 'You sent several messages already. Please try again in a while.',
  }),
});

export default application;
