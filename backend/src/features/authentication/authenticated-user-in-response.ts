import type { Response } from 'express';

import { AuthenticationRequiredError } from '../../errors/application-error.js';
import type { AuthenticatedUser } from './authentication-types.js';

const AUTHENTICATED_USER_LOCALS_KEY = 'authenticatedUser';

export function setAuthenticatedUser(response: Response, user: AuthenticatedUser): void {
  response.locals[AUTHENTICATED_USER_LOCALS_KEY] = user;
}

/** Only call this after the `requireAuthenticatedUser` middleware has run. */
export function getAuthenticatedUser(response: Response): AuthenticatedUser {
  const authenticatedUser = response.locals[AUTHENTICATED_USER_LOCALS_KEY] as
    AuthenticatedUser | undefined;
  if (!authenticatedUser) {
    throw new AuthenticationRequiredError();
  }
  return authenticatedUser;
}
