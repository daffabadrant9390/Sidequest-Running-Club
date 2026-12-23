import { Router, type RequestHandler } from 'express';

import type { createMediaUploadController } from './media-upload-controller.js';

/** All routes here are for admins only. The caller adds the sign-in and role middleware. */
export function createMediaUploadRoutes(dependencies: {
  mediaUploadController: ReturnType<typeof createMediaUploadController>;
  requireAuthenticatedUser: RequestHandler;
  requireAdminRole: RequestHandler;
}): Router {
  const { mediaUploadController, requireAuthenticatedUser, requireAdminRole } = dependencies;
  const mediaUploadRouter = Router();

  mediaUploadRouter.use(requireAuthenticatedUser, requireAdminRole);

  mediaUploadRouter.post('/uploads', mediaUploadController.createUpload);
  mediaUploadRouter.post('/:mediaAssetId/complete-upload', mediaUploadController.completeUpload);
  mediaUploadRouter.get('/', mediaUploadController.listMediaAssets);
  mediaUploadRouter.get('/:mediaAssetId', mediaUploadController.getMediaAsset);
  mediaUploadRouter.delete('/:mediaAssetId', mediaUploadController.deleteMediaAsset);

  return mediaUploadRouter;
}
