import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { Logger } from 'pino';

import { ApplicationError } from '../errors/application-error.js';

function readErrorType(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'type' in error) {
    return typeof error.type === 'string' ? error.type : undefined;
  }
  return undefined;
}

export const handleRouteNotFound: RequestHandler = (request, response) => {
  response.status(404).json({
    error: { code: 'ROUTE_NOT_FOUND', message: `No route for ${request.method} ${request.path}.` },
  });
};

/** One error shape for every failure: { "error": { "code": "...", "message": "..." } } */
export function createErrorHandler(logger: Logger): ErrorRequestHandler {
  return (error, _request, response, next) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    if (error instanceof ApplicationError) {
      response
        .status(error.statusCode)
        .json({ error: { code: error.errorCode, message: error.message } });
      return;
    }

    // Errors raised by the JSON body reader.
    const errorType = readErrorType(error);
    if (errorType === 'entity.parse.failed') {
      response.status(400).json({
        error: { code: 'INVALID_JSON_BODY', message: 'The request body is not valid JSON.' },
      });
      return;
    }
    if (errorType === 'entity.too.large') {
      response.status(413).json({
        error: { code: 'REQUEST_BODY_TOO_LARGE', message: 'The request body is too large.' },
      });
      return;
    }

    logger.error({ err: error }, 'Unhandled error while handling a request');
    response
      .status(500)
      .json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Something went wrong.' } });
  };
}
