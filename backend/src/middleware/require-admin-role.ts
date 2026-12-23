import type { RequestHandler } from 'express';

import { ApplicationError, PermissionDeniedError } from '../errors/application-error.js';
import { getAuthenticatedUser } from '../features/authentication/authenticated-user-in-response.js';

/** Must run after `requireAuthenticatedUser`. The role is checked on the server, not in the UI. */
export const requireAdminRole: RequestHandler = (_request, response, next) => {
  const authenticatedUser = getAuthenticatedUser(response);
  if (authenticatedUser.role !== 'admin') {
    throw new PermissionDeniedError('Only admins can do this.');
  }
  if (authenticatedUser.mustChangePassword) {
    throw new ApplicationError(
      403,
      'PASSWORD_CHANGE_REQUIRED',
      'Please choose a new password before you continue.',
    );
  }
  next();
};
