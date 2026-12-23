import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';

import { ApplicationError } from '../errors/application-error.js';

/**
 * Limits how often one IP address can call a route. The counter lives in the memory of one server
 * instance, so on Vercel it is a basic brake, not a strict guarantee.
 */
export function createRequestLimiter(settings: {
  maxRequests: number;
  windowInMilliseconds: number;
  errorCode: string;
  errorMessage: string;
}): RequestHandler {
  return rateLimit({
    windowMs: settings.windowInMilliseconds,
    limit: settings.maxRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, _response, next) => {
      next(new ApplicationError(429, settings.errorCode, settings.errorMessage));
    },
  });
}
