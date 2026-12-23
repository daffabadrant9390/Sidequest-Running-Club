import { z } from "zod";

import { responsiveImageFieldsSchema } from "@/lib/media/responsive-image";

export const MAX_ACTIVE_HERO_SLIDES = 6;
export const RECOMMENDED_MIN_ACTIVE_HERO_SLIDES = 3;

const heroMediaSchema = z.object({
  id: z.uuid(),
  mediaKind: z.enum(["image", "video"]),
  publicUrl: z.string().nullable(),
  ...responsiveImageFieldsSchema,
});

export const heroSlideSchema = z.object({
  id: z.uuid(),
  headline: z.string(),
  subtitle: z.string().nullable(),
  buttonLabel: z.string().nullable(),
  buttonUrl: z.string().nullable(),
  desktopMedia: heroMediaSchema.nullable(),
  mobileMedia: heroMediaSchema.nullable(),
  altText: z.string(),
  focusX: z.number(),
  focusY: z.number(),
  sortOrder: z.number(),
  active: z.boolean(),
});

export const heroSlideListResponseSchema = z.object({
  slides: z.array(heroSlideSchema),
  /** Counts cover every slide, whatever the visibility filter is. */
  totalCount: z.number(),
  shownCount: z.number(),
  hiddenCount: z.number(),
});
export const heroSlideOrderResponseSchema = z.object({ slides: z.array(heroSlideSchema) });
export const heroSlideResponseSchema = z.object({ slide: heroSlideSchema });

export type HeroSlide = z.infer<typeof heroSlideSchema>;
export type HeroSlideList = z.infer<typeof heroSlideListResponseSchema>;
export type HeroSlideVisibility = "all" | "shown" | "hidden";
