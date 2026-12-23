import { Router, type RequestHandler } from 'express';

import type { OverviewService } from './overview-service.js';

/** Admin route for the dashboard overview. The caller mounts it under /api/overview. */
export function createOverviewRoutes(dependencies: {
  overviewService: OverviewService;
  requireAuthenticatedUser: RequestHandler;
  requireAdminRole: RequestHandler;
}): Router {
  const { overviewService, requireAuthenticatedUser, requireAdminRole } = dependencies;
  const overviewRouter = Router();

  overviewRouter.use(requireAuthenticatedUser, requireAdminRole);
  overviewRouter.get('/', async (_request, response) => {
    response.status(200).json({ overview: await overviewService.getOverview() });
  });

  return overviewRouter;
}
