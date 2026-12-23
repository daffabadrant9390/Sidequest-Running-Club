import { Router, type RequestHandler } from 'express';

import type { createRegistrationController } from '../run-registrations/registration-controller.js';
import type { createRunController } from './run-controller.js';

/** Routes for visitors of the website. No sign-in needed. Mounted under /api/public. */
export function createPublicRunRoutes(dependencies: {
  runController: ReturnType<typeof createRunController>;
  registrationController: ReturnType<typeof createRegistrationController>;
  limitRegistrationSubmissions: RequestHandler;
}): Router {
  const { runController, registrationController, limitRegistrationSubmissions } = dependencies;
  const publicRouter = Router();

  publicRouter.get('/weekly-run', runController.getNextPublishedRun);
  publicRouter.get('/runs', runController.listPublishedRuns);
  publicRouter.post(
    '/runs/:runId/registrations',
    limitRegistrationSubmissions,
    registrationController.submitRegistration,
  );

  return publicRouter;
}
