import { Router, type RequestHandler } from 'express';

import type { createRunOptionController } from './run-option-controller.js';

/** Admin routes for the distances and pace groups a run can offer. Mounted under /api/run-options. */
export function createRunOptionRoutes(dependencies: {
  runOptionController: ReturnType<typeof createRunOptionController>;
  requireAuthenticatedUser: RequestHandler;
  requireAdminRole: RequestHandler;
}): Router {
  const { runOptionController, requireAuthenticatedUser, requireAdminRole } = dependencies;
  const runOptionRouter = Router();

  runOptionRouter.use(requireAuthenticatedUser, requireAdminRole);

  runOptionRouter.get('/distances', runOptionController.listDistanceOptions);
  runOptionRouter.post('/distances', runOptionController.createDistanceOption);
  runOptionRouter.put('/distances/:optionId', runOptionController.updateDistanceOption);
  runOptionRouter.delete('/distances/:optionId', runOptionController.deleteDistanceOption);

  runOptionRouter.get('/pace-groups', runOptionController.listPaceOptions);
  runOptionRouter.post('/pace-groups', runOptionController.createPaceOption);
  runOptionRouter.put('/pace-groups/:optionId', runOptionController.updatePaceOption);
  runOptionRouter.delete('/pace-groups/:optionId', runOptionController.deletePaceOption);

  return runOptionRouter;
}
