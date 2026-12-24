import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express, type RequestHandler } from 'express';
import helmetPackage, { type HelmetOptions } from 'helmet';
import type { Logger } from 'pino';

import type { ApplicationEnvironment } from './configuration/environment.js';
import { createAuthenticationController } from './features/authentication/authentication-controller.js';
import { createAuthenticationRoutes } from './features/authentication/authentication-routes.js';
import type { AuthenticationService } from './features/authentication/authentication-service.js';
import { createContactMessageController } from './features/contact-messages/contact-message-controller.js';
import { createContactMessageRoutes } from './features/contact-messages/contact-message-routes.js';
import type { ContactMessageService } from './features/contact-messages/contact-message-service.js';
import { createGalleryController } from './features/gallery/gallery-controller.js';
import { createGalleryRoutes } from './features/gallery/gallery-routes.js';
import type { GalleryService } from './features/gallery/gallery-service.js';
import { createHeroSlideController } from './features/hero-slides/hero-slide-controller.js';
import { createHeroSlideRoutes } from './features/hero-slides/hero-slide-routes.js';
import type { HeroSlideService } from './features/hero-slides/hero-slide-service.js';
import { createRunOptionController } from './features/run-options/run-option-controller.js';
import { createRunOptionRoutes } from './features/run-options/run-option-routes.js';
import type { RunOptionService } from './features/run-options/run-option-service.js';
import { createLegalPageController } from './features/legal-pages/legal-page-controller.js';
import { createLegalPageRoutes } from './features/legal-pages/legal-page-routes.js';
import type { LegalPageService } from './features/legal-pages/legal-page-service.js';
import { createOverviewRoutes } from './features/overview/overview-routes.js';
import type { OverviewService } from './features/overview/overview-service.js';
import {
  createRevalidateAfterChange,
  type PublicContentRevalidator,
} from './features/public-content/public-content-revalidate.js';
import { createPublicContentRoutes } from './features/public-content/public-content-routes.js';
import { createSiteSettingsController } from './features/site-settings/site-settings-controller.js';
import { createSiteSettingsRoutes } from './features/site-settings/site-settings-routes.js';
import type { SiteSettingsService } from './features/site-settings/site-settings-service.js';
import { createRegistrationController } from './features/run-registrations/registration-controller.js';
import type { RegistrationService } from './features/run-registrations/registration-service.js';
import { createMediaUploadController } from './features/media-uploads/media-upload-controller.js';
import { createMediaUploadRoutes } from './features/media-uploads/media-upload-routes.js';
import type { MediaUploadService } from './features/media-uploads/media-upload-service.js';
import { createPublicRunRoutes } from './features/weekly-runs/public-run-routes.js';
import { createUserManagementController } from './features/user-management/user-management-controller.js';
import { createUserManagementRoutes } from './features/user-management/user-management-routes.js';
import type { UserManagementService } from './features/user-management/user-management-service.js';
import { createRunController } from './features/weekly-runs/run-controller.js';
import { createRunRoutes } from './features/weekly-runs/run-routes.js';
import type { RunService } from './features/weekly-runs/run-service.js';
import { createErrorHandler, handleRouteNotFound } from './middleware/handle-errors.js';
import { requireAdminRole } from './middleware/require-admin-role.js';
import { CSRF_HEADER_NAME, requireCsrfHeader } from './middleware/require-csrf-header.js';
import { createRequireAuthenticatedUser } from './middleware/require-authenticated-user.js';

type CreateSecurityHeadersHandler = (options?: HelmetOptions) => RequestHandler;

// Depending on how the build tool reads the helmet package, the import is either the function
// itself or an object that holds it under `default`. This accepts both, so the build does not
// depend on that choice.
const createSecurityHeadersHandler = ((helmetPackage as unknown as { default?: unknown }).default ??
  helmetPackage) as unknown as CreateSecurityHeadersHandler;

export interface ApplicationDependencies {
  environment: Pick<ApplicationEnvironment, 'NODE_ENV' | 'APP_URL' | 'SESSION_COOKIE_DOMAIN'>;
  logger: Logger;
  authenticationService: AuthenticationService;
  mediaUploadService: MediaUploadService;
  runService: RunService;
  userManagementService: UserManagementService;
  registrationService: RegistrationService;
  siteSettingsService: SiteSettingsService;
  heroSlideService: HeroSlideService;
  galleryService: GalleryService;
  contactMessageService: ContactMessageService;
  legalPageService: LegalPageService;
  runOptionService: RunOptionService;
  overviewService: OverviewService;
  /** Refreshes the public pages after a dashboard change. Left out in tests. */
  revalidatePublicContent?: PublicContentRevalidator;
  limitLoginAttempts: RequestHandler;
  limitRegistrationSubmissions: RequestHandler;
  limitContactSubmissions: RequestHandler;
}

/**
 * Builds the Express app. It does not open a port, so tests can call it directly.
 * The real services are created in `index.ts`.
 */
export function createApplication(dependencies: ApplicationDependencies): Express {
  const {
    environment,
    logger,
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
    revalidatePublicContent,
    limitLoginAttempts,
    limitRegistrationSubmissions,
    limitContactSubmissions,
  } = dependencies;

  const application = express();

  // The API sits behind Vercel's proxy, so use the forwarded client address.
  application.set('trust proxy', 1);
  application.use(createSecurityHeadersHandler());
  application.use(
    cors({
      // Only our own frontend may call the API from a browser.
      origin: new URL(environment.APP_URL).origin,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', CSRF_HEADER_NAME],
      maxAge: 600,
    }),
  );
  application.use(express.json({ limit: '100kb' }));
  application.use(cookieParser());

  application.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' });
  });

  application.use('/api', requireCsrfHeader);

  const requireAuthenticatedUser = createRequireAuthenticatedUser(authenticationService);

  application.use(
    '/api/authentication',
    createAuthenticationRoutes({
      authenticationController: createAuthenticationController({
        authenticationService,
        isProduction: environment.NODE_ENV === 'production',
        cookieDomain: environment.SESSION_COOKIE_DOMAIN,
      }),
      limitLoginAttempts,
      requireAuthenticatedUser,
    }),
  );

  application.use(
    '/api/media-assets',
    createMediaUploadRoutes({
      mediaUploadController: createMediaUploadController(mediaUploadService),
      requireAuthenticatedUser,
      requireAdminRole,
    }),
  );

  if (revalidatePublicContent !== undefined) {
    application.use(
      ['/api/runs', '/api/settings', '/api/hero-slides', '/api/gallery-items', '/api/legal-pages'],
      createRevalidateAfterChange(revalidatePublicContent),
    );
  }

  const runController = createRunController(runService);
  const registrationController = createRegistrationController(registrationService);

  application.use(
    '/api/runs',
    createRunRoutes({
      runController,
      registrationController,
      requireAuthenticatedUser,
      requireAdminRole,
    }),
  );

  application.use(
    '/api/users',
    createUserManagementRoutes({
      userManagementController: createUserManagementController(userManagementService),
      requireAuthenticatedUser,
      requireAdminRole,
    }),
  );

  application.use(
    '/api/public',
    createPublicRunRoutes({ runController, registrationController, limitRegistrationSubmissions }),
  );

  const heroSlideController = createHeroSlideController(heroSlideService);
  const galleryController = createGalleryController(galleryService);
  const contactMessageController = createContactMessageController(contactMessageService);
  const legalPageController = createLegalPageController(legalPageService);

  application.use(
    '/api/settings',
    createSiteSettingsRoutes({
      siteSettingsController: createSiteSettingsController(siteSettingsService),
      requireAuthenticatedUser,
      requireAdminRole,
    }),
  );
  application.use(
    '/api/hero-slides',
    createHeroSlideRoutes({ heroSlideController, requireAuthenticatedUser, requireAdminRole }),
  );
  application.use(
    '/api/gallery-items',
    createGalleryRoutes({ galleryController, requireAuthenticatedUser, requireAdminRole }),
  );
  application.use(
    '/api/run-options',
    createRunOptionRoutes({
      runOptionController: createRunOptionController(runOptionService),
      requireAuthenticatedUser,
      requireAdminRole,
    }),
  );
  application.use(
    '/api/legal-pages',
    createLegalPageRoutes({ legalPageController, requireAuthenticatedUser, requireAdminRole }),
  );
  application.use(
    '/api/messages',
    createContactMessageRoutes({
      contactMessageController,
      requireAuthenticatedUser,
      requireAdminRole,
    }),
  );
  application.use(
    '/api/overview',
    createOverviewRoutes({ overviewService, requireAuthenticatedUser, requireAdminRole }),
  );

  application.use(
    '/api/public',
    createPublicContentRoutes({
      heroSlideController,
      galleryController,
      contactMessageController,
      legalPageController,
      siteSettingsService,
      limitContactSubmissions,
    }),
  );

  application.use(handleRouteNotFound);
  application.use(createErrorHandler(logger));

  return application;
}
