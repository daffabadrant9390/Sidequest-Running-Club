import { Router, type RequestHandler } from 'express';

import type { createHeroSlideController } from './hero-slide-controller.js';

/** Admin routes for hero slides. The caller mounts them under /api/hero-slides. */
export function createHeroSlideRoutes(dependencies: {
  heroSlideController: ReturnType<typeof createHeroSlideController>;
  requireAuthenticatedUser: RequestHandler;
  requireAdminRole: RequestHandler;
}): Router {
  const { heroSlideController, requireAuthenticatedUser, requireAdminRole } = dependencies;
  const heroSlideRouter = Router();

  heroSlideRouter.use(requireAuthenticatedUser, requireAdminRole);
  heroSlideRouter.get('/', heroSlideController.listSlides);
  heroSlideRouter.post('/', heroSlideController.createSlide);
  // Must come before the routes with :slideId, or "order" would be read as an id.
  heroSlideRouter.put('/order', heroSlideController.reorderSlides);
  heroSlideRouter.patch('/:slideId', heroSlideController.updateSlide);
  heroSlideRouter.delete('/:slideId', heroSlideController.deleteSlide);

  return heroSlideRouter;
}
