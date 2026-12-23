import type { Request, Response } from 'express';

import { parseWithSchema } from '../../errors/parse-with-schema.js';
import { getAuthenticatedUser } from './authenticated-user-in-response.js';
import { changePasswordRequestSchema, logInRequestSchema } from './authentication-schemas.js';
import type { AuthenticationService } from './authentication-service.js';
import {
  SESSION_COOKIE_NAME,
  buildClearedSessionCookieOptions,
  buildSessionCookieOptions,
} from './session-cookie.js';

export function createAuthenticationController(dependencies: {
  authenticationService: AuthenticationService;
  isProduction: boolean;
  cookieDomain: string | undefined;
}) {
  const { authenticationService, isProduction, cookieDomain } = dependencies;

  return {
    logIn: async (request: Request, response: Response): Promise<void> => {
      const credentials = parseWithSchema(logInRequestSchema, request.body);
      const { sessionToken, user } = await authenticationService.logIn(credentials);

      response.cookie(
        SESSION_COOKIE_NAME,
        sessionToken,
        buildSessionCookieOptions({ isProduction, cookieDomain }),
      );
      response.status(200).json({ user });
    },

    logOut: (_request: Request, response: Response): void => {
      response.clearCookie(
        SESSION_COOKIE_NAME,
        buildClearedSessionCookieOptions({ isProduction, cookieDomain }),
      );
      response.status(204).end();
    },

    changePassword: async (request: Request, response: Response): Promise<void> => {
      const passwordChange = parseWithSchema(changePasswordRequestSchema, request.body);
      const updatedUser = await authenticationService.changeOwnPassword({
        userId: getAuthenticatedUser(response).id,
        ...passwordChange,
      });
      response.status(200).json({ user: updatedUser });
    },

    getCurrentUser: (_request: Request, response: Response): void => {
      response.status(200).json({ user: getAuthenticatedUser(response) });
    },
  };
}
