import { Router, type RequestHandler } from 'express';

import type { createContactMessageController } from '../contact-messages/contact-message-controller.js';
import type { createGalleryController } from '../gallery/gallery-controller.js';
import type { createHeroSlideController } from '../hero-slides/hero-slide-controller.js';
import type { SiteSettingsService } from '../site-settings/site-settings-service.js';

/** Content for visitors of the website. No sign-in needed. Mounted under /api/public. */
export function createPublicContentRoutes(dependencies: {
  heroSlideController: ReturnType<typeof createHeroSlideController>;
  galleryController: ReturnType<typeof createGalleryController>;
  contactMessageController: ReturnType<typeof createContactMessageController>;
  siteSettingsService: SiteSettingsService;
  limitContactSubmissions: RequestHandler;
}): Router {
  const {
    heroSlideController,
    galleryController,
    contactMessageController,
    siteSettingsService,
    limitContactSubmissions,
  } = dependencies;
  const publicRouter = Router();

  publicRouter.get('/hero-slides', heroSlideController.listActiveSlides);
  publicRouter.get('/gallery', galleryController.listPublishedItems);
  publicRouter.get('/settings', async (_request, response) => {
    response.status(200).json({ settings: await siteSettingsService.getSettings() });
  });
  publicRouter.post('/messages', limitContactSubmissions, contactMessageController.submitMessage);

  return publicRouter;
}
