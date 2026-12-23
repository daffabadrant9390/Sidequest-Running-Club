import { z } from 'zod';

const galleryFieldsSchema = z.object({
  mediaId: z.uuid(),
  caption: z.string().trim().max(200).nullable(),
  altText: z.string().trim().max(200).nullable(),
  tag: z.string().trim().min(1).max(30),
  published: z.boolean(),
});

export const createGalleryItemRequestSchema = galleryFieldsSchema.partial().required({
  mediaId: true,
  tag: true,
});

export const updateGalleryItemRequestSchema = galleryFieldsSchema.omit({ mediaId: true }).partial();

export const galleryItemIdParametersSchema = z.object({ itemId: z.uuid() });

export const listGalleryItemsQuerySchema = z.object({
  tag: z.string().trim().min(1).max(30).optional(),
  /** Admin only: which items to list by whether the website shows them. */
  visibility: z.enum(['all', 'shown', 'hidden']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
});

export const reorderGalleryItemsRequestSchema = z.object({
  itemIds: z.array(z.uuid()).min(1).max(2000),
});

export type GalleryVisibilityFilter = z.infer<typeof listGalleryItemsQuerySchema>['visibility'];

export type CreateGalleryItemRequest = z.infer<typeof createGalleryItemRequestSchema>;
export type UpdateGalleryItemRequest = z.infer<typeof updateGalleryItemRequestSchema>;
