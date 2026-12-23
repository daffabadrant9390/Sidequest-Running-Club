import {
  ApplicationError,
  AuthenticationRequiredError,
  ConflictError,
  PermissionDeniedError,
  ResourceNotFoundError,
  ValidationFailedError,
} from './application-error.js';

describe('application errors', () => {
  it('carry a status code, an error code and a message', () => {
    const error = new ApplicationError(418, 'TEAPOT', 'I am a teapot.');

    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      statusCode: 418,
      errorCode: 'TEAPOT',
      message: 'I am a teapot.',
    });
  });

  it('have the right status for each kind', () => {
    expect(new ValidationFailedError('bad')).toMatchObject({
      statusCode: 422,
      errorCode: 'VALIDATION_FAILED',
    });
    expect(new ResourceNotFoundError('RUN_NOT_FOUND', 'No run.')).toMatchObject({
      statusCode: 404,
      errorCode: 'RUN_NOT_FOUND',
    });
    expect(new ConflictError('ALREADY_THERE', 'Exists.')).toMatchObject({
      statusCode: 409,
      errorCode: 'ALREADY_THERE',
    });
  });

  it('use a default message for sign-in and permission errors, unless one is given', () => {
    expect(new AuthenticationRequiredError().message).toMatch(/sign in/i);
    expect(new AuthenticationRequiredError('Custom.').message).toBe('Custom.');
    expect(new PermissionDeniedError().statusCode).toBe(403);
    expect(new PermissionDeniedError().message).toMatch(/not allowed/i);
    expect(new PermissionDeniedError('Custom.').message).toBe('Custom.');
  });
});
