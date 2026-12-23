import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import {
  createGalleryItemRequestSchema,
  galleryItemIdParametersSchema,
  listGalleryItemsQuerySchema,
  reorderGalleryItemsRequestSchema,
  updateGalleryItemRequestSchema,
} from './gallery-schemas.js';
import type { GalleryService } from './gallery-service.js';

export function createGalleryController(galleryService: GalleryService) {
  return {
    listItems: async (request: Request, response: Response): Promise<void> => {
      const listFilter = parseWithSchema(listGalleryItemsQuerySchema, request.query);
      const [pagedItems, summary] = await Promise.all([
        galleryService.listItems({ ...listFilter, publishedOnly: false }),
        galleryService.getSummary(),
      ]);
      response.status(200).json({ ...pagedItems, ...summary });
    },

    listPublishedItems: async (request: Request, response: Response): Promise<void> => {
      const listFilter = parseWithSchema(listGalleryItemsQuerySchema, request.query);
      response
        .status(200)
        .json(await galleryService.listItems({ ...listFilter, publishedOnly: true }));
    },

    createItem: async (request: Request, response: Response): Promise<void> => {
      const itemInput = parseWithSchema(createGalleryItemRequestSchema, request.body);
      response.status(201).json({ item: await galleryService.createItem(itemInput) });
    },

    updateItem: async (request: Request, response: Response): Promise<void> => {
      const { itemId } = parseWithSchema(galleryItemIdParametersSchema, request.params);
      const itemInput = parseWithSchema(updateGalleryItemRequestSchema, request.body);
      response.status(200).json({ item: await galleryService.updateItem(itemId, itemInput) });
    },

    deleteItem: async (request: Request, response: Response): Promise<void> => {
      const { itemId } = parseWithSchema(galleryItemIdParametersSchema, request.params);
      await galleryService.deleteItem(itemId);
      response.status(204).end();
    },

    reorderItems: async (request: Request, response: Response): Promise<void> => {
      const { itemIds } = parseWithSchema(reorderGalleryItemsRequestSchema, request.body);
      await galleryService.reorderItems(itemIds);
      response.status(204).end();
    },
  };
}
