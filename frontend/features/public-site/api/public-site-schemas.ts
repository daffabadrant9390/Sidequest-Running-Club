import { z } from "zod";

import { heroSlideSchema } from "@/features/hero-slides/api/hero-slide-schemas";

/** The slides of the home page: only the ones that are shown on the website, in order. */
export const publicHeroSlidesResponseSchema = z.object({ slides: z.array(heroSlideSchema) });
