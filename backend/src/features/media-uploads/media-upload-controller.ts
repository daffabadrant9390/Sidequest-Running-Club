import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import { getAuthenticatedUser } from '../authentication/authenticated-user-in-response.js';
import {
  createUploadRequestSchema,
  listMediaAssetsQuerySchema,
  mediaAssetIdParametersSchema,
} from './media-upload-schemas.js';
import type { MediaUploadService } from './media-upload-service.js';

export function createMediaUploadController(mediaUploadService: MediaUploadService) {
  return {
    createUpload: async (request: Request, response: Response): Promise<void> => {
      const uploadRequest = parseWithSchema(createUploadRequestSchema, request.body);
      const createdUpload = await mediaUploadService.createUpload(
        uploadRequest,
        getAuthenticatedUser(response),
      );
      response.status(201).json(createdUpload);
    },

    completeUpload: async (request: Request, response: Response): Promise<void> => {
      const { mediaAssetId } = parseWithSchema(mediaAssetIdParametersSchema, request.params);
      const mediaAsset = await mediaUploadService.completeUpload(mediaAssetId);
      response.status(200).json({ mediaAsset });
    },

    getMediaAsset: async (request: Request, response: Response): Promise<void> => {
      const { mediaAssetId } = parseWithSchema(mediaAssetIdParametersSchema, request.params);
      const mediaAsset = await mediaUploadService.getMediaAsset(mediaAssetId);
      response.status(200).json({ mediaAsset });
    },

    listMediaAssets: async (request: Request, response: Response): Promise<void> => {
      const listFilter = parseWithSchema(listMediaAssetsQuerySchema, request.query);
      response.status(200).json(await mediaUploadService.listMediaAssets(listFilter));
    },

    deleteMediaAsset: async (request: Request, response: Response): Promise<void> => {
      const { mediaAssetId } = parseWithSchema(mediaAssetIdParametersSchema, request.params);
      await mediaUploadService.deleteMediaAsset(mediaAssetId);
      response.status(204).end();
    },
  };
}
