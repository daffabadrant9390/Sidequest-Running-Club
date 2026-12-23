import { z } from 'zod';

export const MAX_ACTIVE_HERO_SLIDES = 6;

const webAddressSchema = z.url({ protocol: /^https?$/ }).max(500);
// A button can also point to a page of our own site, for example /weekly-run.
const buttonAddressSchema = z.union([
  webAddressSchema,
  z.string().regex(/^\/[A-Za-z0-9\-_/#?=&]*$/),
]);

const heroSlideFieldsSchema = z.object({
  headline: z.string().trim().min(1).max(80),
  subtitle: z.string().trim().max(200).nullable(),
  buttonLabel: z.string().trim().min(1).max(30).nullable(),
  buttonUrl: buttonAddressSchema.nullable(),
  desktopMediaId: z.uuid(),
  mobileMediaId: z.uuid().nullable(),
  altText: z.string().trim().min(1).max(200),
  focusX: z.number().int().min(0).max(100),
  focusY: z.number().int().min(0).max(100),
  active: z.boolean(),
});

export const createHeroSlideRequestSchema = heroSlideFieldsSchema.partial().required({
  headline: true,
  desktopMediaId: true,
  altText: true,
});

export const updateHeroSlideRequestSchema = heroSlideFieldsSchema.partial();

export const heroSlideIdParametersSchema = z.object({ slideId: z.uuid() });

export const listHeroSlidesQuerySchema = z.object({
  visibility: z.enum(['all', 'shown', 'hidden']).default('all'),
});

export const reorderHeroSlidesRequestSchema = z.object({
  slideIds: z.array(z.uuid()).min(1).max(50),
});

export type HeroSlideVisibilityFilter = z.infer<typeof listHeroSlidesQuerySchema>['visibility'];
export type CreateHeroSlideRequest = z.infer<typeof createHeroSlideRequestSchema>;
export type UpdateHeroSlideRequest = z.infer<typeof updateHeroSlideRequestSchema>;
