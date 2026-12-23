/**
 * An expected failure that the central error handler turns into a JSON response:
 * { "error": { "code": "...", "message": "..." } }
 */
export class ApplicationError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;

  constructor(statusCode: number, errorCode: string, message: string) {
    super(message);
    this.name = 'ApplicationError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export class ValidationFailedError extends ApplicationError {
  constructor(message: string) {
    super(422, 'VALIDATION_FAILED', message);
  }
}

export class AuthenticationRequiredError extends ApplicationError {
  constructor(message = 'You need to sign in first.') {
    super(401, 'AUTHENTICATION_REQUIRED', message);
  }
}

export class PermissionDeniedError extends ApplicationError {
  constructor(message = 'You are not allowed to do this.') {
    super(403, 'PERMISSION_DENIED', message);
  }
}

export class ResourceNotFoundError extends ApplicationError {
  constructor(errorCode: string, message: string) {
    super(404, errorCode, message);
  }
}

export class ConflictError extends ApplicationError {
  constructor(errorCode: string, message: string) {
    super(409, errorCode, message);
  }
}
