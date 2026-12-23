import { Router, type RequestHandler } from 'express';

import type { createContactMessageController } from './contact-message-controller.js';

/** Admin routes for the inbox. The caller mounts them under /api/messages. */
export function createContactMessageRoutes(dependencies: {
  contactMessageController: ReturnType<typeof createContactMessageController>;
  requireAuthenticatedUser: RequestHandler;
  requireAdminRole: RequestHandler;
}): Router {
  const { contactMessageController, requireAuthenticatedUser, requireAdminRole } = dependencies;
  const contactMessageRouter = Router();

  contactMessageRouter.use(requireAuthenticatedUser, requireAdminRole);
  contactMessageRouter.get('/', contactMessageController.listMessages);
  contactMessageRouter.patch('/:messageId', contactMessageController.updateMessage);

  return contactMessageRouter;
}
