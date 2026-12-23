import type { NextFunction, Request, Response } from 'express';
import { pino } from 'pino';

import { ApplicationError } from '../errors/application-error.js';
import { createErrorHandler } from './handle-errors.js';

function createFakeResponse(headersSent = false) {
  const jsonBody = jest.fn();
  const response = {
    headersSent,
    status: jest.fn().mockReturnThis(),
    json: jsonBody,
  };
  return { response: response as unknown as Response, status: response.status, jsonBody };
}

describe('createErrorHandler', () => {
  const logger = pino({ level: 'silent' });
  const errorLogger = jest.spyOn(logger, 'error');
  const handleError = createErrorHandler(logger);
  const request = {} as Request;

  beforeEach(() => {
    errorLogger.mockClear();
  });

  it('turns an application error into its status and error shape', () => {
    const { response, status, jsonBody } = createFakeResponse();

    handleError(
      new ApplicationError(409, 'SOME_CONFLICT', 'Conflict.'),
      request,
      response,
      jest.fn(),
    );

    expect(status).toHaveBeenCalledWith(409);
    expect(jsonBody).toHaveBeenCalledWith({
      error: { code: 'SOME_CONFLICT', message: 'Conflict.' },
    });
    expect(errorLogger).not.toHaveBeenCalled();
  });

  it('answers 400 for a body that is not valid JSON', () => {
    const { response, status, jsonBody } = createFakeResponse();

    handleError({ type: 'entity.parse.failed' }, request, response, jest.fn());

    expect(status).toHaveBeenCalledWith(400);
    expect(jsonBody).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.objectContaining({ code: 'INVALID_JSON_BODY' }) }),
    );
  });

  it('answers 413 for a body that is too large', () => {
    const { response, status } = createFakeResponse();

    handleError({ type: 'entity.too.large' }, request, response, jest.fn());

    expect(status).toHaveBeenCalledWith(413);
  });

  it('hides the details of an unexpected error and logs it', () => {
    const { response, status, jsonBody } = createFakeResponse();

    handleError(new Error('database password is hunter2'), request, response, jest.fn());

    expect(status).toHaveBeenCalledWith(500);
    expect(jsonBody).toHaveBeenCalledWith({
      error: { code: 'INTERNAL_SERVER_ERROR', message: 'Something went wrong.' },
    });
    expect(errorLogger).toHaveBeenCalledTimes(1);
  });

  it('handles an error that is not an object', () => {
    const { response, status } = createFakeResponse();

    handleError('plain text', request, response, jest.fn());

    expect(status).toHaveBeenCalledWith(500);
  });

  it('hands the error to Express when the response already started', () => {
    const { response, status } = createFakeResponse(true);
    const next: NextFunction = jest.fn();
    const originalError = new Error('late failure');

    handleError(originalError, request, response, next);

    expect(next).toHaveBeenCalledWith(originalError);
    expect(status).not.toHaveBeenCalled();
  });
});
