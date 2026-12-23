import type { RequestHandler } from 'express';

import { setAuthenticatedUser } from '../features/authentication/authenticated-user-in-response.js';
import type { AuthenticationService } from '../features/authentication/authentication-service.js';
import { SESSION_COOKIE_NAME } from '../features/authentication/session-cookie.js';
import { AuthenticationRequiredError } from '../errors/application-error.js';

/** Reads the login cookie and puts the signed-in user on the response. Answers 401 otherwise. */
export function createRequireAuthenticatedUser(
  authenticationService: AuthenticationService,
): RequestHandler {
  return async (request, response, next) => {
    const cookies = request.cookies as Record<string, unknown> | undefined;
    const sessionToken = cookies?.[SESSION_COOKIE_NAME];

    if (typeof sessionToken !== 'string' || sessionToken === '') {
      throw new AuthenticationRequiredError();
    }

    const authenticatedUser = await authenticationService.findUserForSessionToken(sessionToken);
    if (!authenticatedUser) {
      throw new AuthenticationRequiredError('Your session has ended. Please sign in again.');
    }

    setAuthenticatedUser(response, authenticatedUser);
    next();
  };
}
