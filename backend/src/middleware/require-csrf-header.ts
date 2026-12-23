import type { RequestHandler } from 'express';

import { ApplicationError } from '../errors/application-error.js';

export const CSRF_HEADER_NAME = 'x-csrf-protection';
const METHODS_THAT_DO_NOT_CHANGE_DATA = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Requests that change data must carry a custom header. A browser cannot add this header on a
 * request sent from another website unless CORS allows it, and CORS only allows our own frontend.
 */
export const requireCsrfHeader: RequestHandler = (request, _response, next) => {
  if (METHODS_THAT_DO_NOT_CHANGE_DATA.has(request.method)) {
    next();
    return;
  }
  if (request.get(CSRF_HEADER_NAME) !== '1') {
    throw new ApplicationError(
      403,
      'CSRF_HEADER_MISSING',
      `Requests that change data need the ${CSRF_HEADER_NAME} header.`,
    );
  }
  next();
};
