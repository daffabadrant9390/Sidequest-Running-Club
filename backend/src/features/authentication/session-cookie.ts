import type { CookieOptions } from 'express';

import { SESSION_LIFETIME_IN_MILLISECONDS } from './session-token.js';

export const SESSION_COOKIE_NAME = 'sidequest_session';

interface SessionCookieSettings {
  isProduction: boolean;
  cookieDomain: string | undefined;
}

/**
 * The cookie is invisible to page scripts (httpOnly), only sent over https in production (secure)
 * and not sent from other sites (sameSite). The domain is shared by the site and the API.
 * These options must be identical when the cookie is set and when it is removed.
 */
function buildBaseSessionCookieOptions(settings: SessionCookieSettings): CookieOptions {
  const baseOptions: CookieOptions = {
    httpOnly: true,
    secure: settings.isProduction,
    sameSite: 'lax',
    path: '/',
  };
  if (settings.cookieDomain) {
    baseOptions.domain = settings.cookieDomain;
  }
  return baseOptions;
}

export function buildSessionCookieOptions(settings: SessionCookieSettings): CookieOptions {
  return { ...buildBaseSessionCookieOptions(settings), maxAge: SESSION_LIFETIME_IN_MILLISECONDS };
}

export function buildClearedSessionCookieOptions(settings: SessionCookieSettings): CookieOptions {
  return buildBaseSessionCookieOptions(settings);
}
