import { Router, type RequestHandler } from 'express';

import type { createRegistrationController } from '../run-registrations/registration-controller.js';
import type { createRunController } from './run-controller.js';

/** Admin routes for runs and their registrations. The caller mounts them under /api/runs. */
export function createRunRoutes(dependencies: {
  runController: ReturnType<typeof createRunController>;
  registrationController: ReturnType<typeof createRegistrationController>;
  requireAuthenticatedUser: RequestHandler;
  requireAdminRole: RequestHandler;
}): Router {
  const { runController, registrationController, requireAuthenticatedUser, requireAdminRole } =
    dependencies;
  const runRouter = Router();

  runRouter.use(requireAuthenticatedUser, requireAdminRole);

  runRouter.post('/', runController.createRun);
  runRouter.get('/', runController.listRuns);
  runRouter.get('/:runId', runController.getRun);
  runRouter.patch('/:runId', runController.updateRun);
  runRouter.post('/:runId/publish', runController.publishRun);
  runRouter.post('/:runId/unpublish', runController.unpublishRun);
  runRouter.post('/:runId/archive', runController.archiveRun);
  runRouter.post('/:runId/duplicate', runController.duplicateRun);

  runRouter.get('/:runId/registrations', registrationController.listRegistrations);
  // Must come before the route with :registrationId, or "export" would be read as an id.
  runRouter.get('/:runId/registrations/export', registrationController.exportRegistrations);
  runRouter.patch(
    '/:runId/registrations/:registrationId',
    registrationController.updateRegistrationStatus,
  );
  runRouter.delete(
    '/:runId/registrations/:registrationId',
    registrationController.deleteRegistration,
  );

  return runRouter;
}
