import { Router, type RequestHandler } from 'express';

import type { createSiteSettingsController } from './site-settings-controller.js';

/** Admin routes for the site settings. The caller mounts them under /api/settings. */
export function createSiteSettingsRoutes(dependencies: {
  siteSettingsController: ReturnType<typeof createSiteSettingsController>;
  requireAuthenticatedUser: RequestHandler;
  requireAdminRole: RequestHandler;
}): Router {
  const { siteSettingsController, requireAuthenticatedUser, requireAdminRole } = dependencies;
  const siteSettingsRouter = Router();

  siteSettingsRouter.use(requireAuthenticatedUser, requireAdminRole);
  siteSettingsRouter.get('/', siteSettingsController.getSettings);
  siteSettingsRouter.patch('/', siteSettingsController.updateSettings);

  return siteSettingsRouter;
}
