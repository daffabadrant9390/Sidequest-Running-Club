import type { RequestHandler } from 'express';

import { createRequestLimiter } from './limit-requests.js';

export function createLoginAttemptLimiter(settings: {
  maxAttempts: number;
  windowInMilliseconds: number;
}): RequestHandler {
  return createRequestLimiter({
    maxRequests: settings.maxAttempts,
    windowInMilliseconds: settings.windowInMilliseconds,
    errorCode: 'TOO_MANY_LOGIN_ATTEMPTS',
    errorMessage: 'Too many sign-in attempts. Please wait a few minutes and try again.',
  });
}
