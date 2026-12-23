import { Router, type RequestHandler } from 'express';

import type { createAuthenticationController } from './authentication-controller.js';

export function createAuthenticationRoutes(dependencies: {
  authenticationController: ReturnType<typeof createAuthenticationController>;
  limitLoginAttempts: RequestHandler;
  requireAuthenticatedUser: RequestHandler;
}): Router {
  const { authenticationController, limitLoginAttempts, requireAuthenticatedUser } = dependencies;
  const authenticationRouter = Router();

  authenticationRouter.post('/log-in', limitLoginAttempts, authenticationController.logIn);
  authenticationRouter.post('/log-out', authenticationController.logOut);
  authenticationRouter.get(
    '/current-user',
    requireAuthenticatedUser,
    authenticationController.getCurrentUser,
  );

  authenticationRouter.post(
    '/change-password',
    limitLoginAttempts,
    requireAuthenticatedUser,
    authenticationController.changePassword,
  );

  return authenticationRouter;
}
