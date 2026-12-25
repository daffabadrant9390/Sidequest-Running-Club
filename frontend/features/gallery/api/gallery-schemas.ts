import { z } from "zod";

import { responsiveImageFieldsSchema } from "@/lib/media/responsive-image";

export const galleryItemSchema = z.object({
  id: z.uuid(),
  media: z
    .object({
      id: z.uuid(),
      mediaKind: z.enum(["image", "video"]),
      publicUrl: z.string().nullable(),
      ...responsiveImageFieldsSchema,
    })
    .nullable(),
  caption: z.string().nullable(),
  altText: z.string().nullable(),
  tag: z.string(),
  sortOrder: z.number(),
  published: z.boolean(),
});

export const galleryListResponseSchema = z.object({
  items: z.array(galleryItemSchema),
  page: z.number(),
  pageSize: z.number(),
  totalCount: z.number(),
  tags: z.array(z.object({ tag: z.string(), itemCount: z.number() })),
  photoCount: z.number(),
  videoCount: z.number(),
  shownCount: z.number(),
  hiddenCount: z.number(),
});

/**
 * What the public gallery endpoint answers: one page of items and the tags. The counts for the
 * dashboard (photos, videos, shown, hidden) are only sent to the admin, so they are not required here.
 */
export const publicGalleryListResponseSchema = galleryListResponseSchema.omit({
  photoCount: true,
  videoCount: true,
  shownCount: true,
  hiddenCount: true,
});

export const galleryItemResponseSchema = z.object({ item: galleryItemSchema });

export const galleryVisibilitySchema = z.enum(["all", "shown", "hidden"]);
export type GalleryVisibility = z.infer<typeof galleryVisibilitySchema>;

export type GalleryItem = z.infer<typeof galleryItemSchema>;
export type GalleryList = z.infer<typeof galleryListResponseSchema>;
export type PublicGalleryList = z.infer<typeof publicGalleryListResponseSchema>;

/** Tags offered when nothing exists yet. Admins can always type their own. */
export const SUGGESTED_GALLERY_TAGS = ["Long Run", "Shoot", "Event", "Community"] as const;
export const MAX_FILES_PER_UPLOAD = 20;
