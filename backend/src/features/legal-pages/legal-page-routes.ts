import { Router, type RequestHandler } from 'express';

import type { createLegalPageController } from './legal-page-controller.js';

/** Admin routes for the legal pages. The caller mounts them under /api/legal-pages. */
export function createLegalPageRoutes(dependencies: {
  legalPageController: ReturnType<typeof createLegalPageController>;
  requireAuthenticatedUser: RequestHandler;
  requireAdminRole: RequestHandler;
}): Router {
  const { legalPageController, requireAuthenticatedUser, requireAdminRole } = dependencies;
  const legalPageRouter = Router();

  legalPageRouter.use(requireAuthenticatedUser, requireAdminRole);
  legalPageRouter.get('/:kind', legalPageController.getPageForDashboard);
  legalPageRouter.put('/:kind', legalPageController.saveDetails);
  legalPageRouter.post('/:kind/sections', legalPageController.createSection);
  // Must come before the routes with :sectionId, or "order" would be read as an id.
  legalPageRouter.put('/:kind/sections/order', legalPageController.reorderSections);
  legalPageRouter.patch('/:kind/sections/:sectionId', legalPageController.updateSection);
  legalPageRouter.delete('/:kind/sections/:sectionId', legalPageController.deleteSection);

  return legalPageRouter;
}
