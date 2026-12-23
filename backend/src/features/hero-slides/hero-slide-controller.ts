import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import {
  createHeroSlideRequestSchema,
  heroSlideIdParametersSchema,
  listHeroSlidesQuerySchema,
  reorderHeroSlidesRequestSchema,
  updateHeroSlideRequestSchema,
} from './hero-slide-schemas.js';
import type { HeroSlideService } from './hero-slide-service.js';

export function createHeroSlideController(heroSlideService: HeroSlideService) {
  return {
    listSlides: async (request: Request, response: Response): Promise<void> => {
      const { visibility } = parseWithSchema(listHeroSlidesQuerySchema, request.query);
      response.status(200).json(await heroSlideService.listSlides(visibility));
    },

    listActiveSlides: async (_request: Request, response: Response): Promise<void> => {
      response.status(200).json({ slides: await heroSlideService.listActiveSlides() });
    },

    createSlide: async (request: Request, response: Response): Promise<void> => {
      const slideInput = parseWithSchema(createHeroSlideRequestSchema, request.body);
      response.status(201).json({ slide: await heroSlideService.createSlide(slideInput) });
    },

    updateSlide: async (request: Request, response: Response): Promise<void> => {
      const { slideId } = parseWithSchema(heroSlideIdParametersSchema, request.params);
      const slideInput = parseWithSchema(updateHeroSlideRequestSchema, request.body);
      response.status(200).json({ slide: await heroSlideService.updateSlide(slideId, slideInput) });
    },

    deleteSlide: async (request: Request, response: Response): Promise<void> => {
      const { slideId } = parseWithSchema(heroSlideIdParametersSchema, request.params);
      await heroSlideService.deleteSlide(slideId);
      response.status(204).end();
    },

    reorderSlides: async (request: Request, response: Response): Promise<void> => {
      const { slideIds } = parseWithSchema(reorderHeroSlidesRequestSchema, request.body);
      response.status(200).json({ slides: await heroSlideService.reorderSlides(slideIds) });
    },
  };
}
