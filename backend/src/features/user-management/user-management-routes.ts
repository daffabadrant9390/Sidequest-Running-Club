import { Router, type RequestHandler } from 'express';

import type { createUserManagementController } from './user-management-controller.js';

/** Admin only. The caller mounts it under /api/users. */
export function createUserManagementRoutes(dependencies: {
  userManagementController: ReturnType<typeof createUserManagementController>;
  requireAuthenticatedUser: RequestHandler;
  requireAdminRole: RequestHandler;
}): Router {
  const { userManagementController, requireAuthenticatedUser, requireAdminRole } = dependencies;
  const userRouter = Router();

  userRouter.use(requireAuthenticatedUser, requireAdminRole);

  userRouter.get('/', userManagementController.listUsers);
  userRouter.post('/', userManagementController.createUser);
  userRouter.patch('/:userId', userManagementController.updateUser);
  userRouter.post('/:userId/reset-password', userManagementController.resetPassword);
  userRouter.delete('/:userId', userManagementController.deleteUser);

  return userRouter;
}
