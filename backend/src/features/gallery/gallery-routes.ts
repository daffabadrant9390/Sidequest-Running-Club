import { Router, type RequestHandler } from 'express';

import type { createGalleryController } from './gallery-controller.js';

/** Admin routes for the gallery. The caller mounts them under /api/gallery-items. */
export function createGalleryRoutes(dependencies: {
  galleryController: ReturnType<typeof createGalleryController>;
  requireAuthenticatedUser: RequestHandler;
  requireAdminRole: RequestHandler;
}): Router {
  const { galleryController, requireAuthenticatedUser, requireAdminRole } = dependencies;
  const galleryRouter = Router();

  galleryRouter.use(requireAuthenticatedUser, requireAdminRole);
  galleryRouter.get('/', galleryController.listItems);
  galleryRouter.post('/', galleryController.createItem);
  // Must come before the routes with :itemId, or "order" would be read as an id.
  galleryRouter.put('/order', galleryController.reorderItems);
  galleryRouter.patch('/:itemId', galleryController.updateItem);
  galleryRouter.delete('/:itemId', galleryController.deleteItem);

  return galleryRouter;
}
