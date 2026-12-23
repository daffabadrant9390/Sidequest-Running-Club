import type { z } from 'zod';

import { ValidationFailedError } from './application-error.js';

/**
 * Checks request input (body, params or query) against a Zod schema.
 * Throws a ValidationFailedError that lists which fields are wrong.
 */
export function parseWithSchema<TSchema extends z.ZodType>(
  schema: TSchema,
  requestInput: unknown,
): z.output<TSchema> {
  const parsedInput = schema.safeParse(requestInput);

  if (!parsedInput.success) {
    const problemDescriptions = parsedInput.error.issues.map((issue) => {
      const fieldPath = issue.path.join('.');
      return fieldPath === '' ? issue.message : `${fieldPath}: ${issue.message}`;
    });
    throw new ValidationFailedError(problemDescriptions.join('; '));
  }

  return parsedInput.data;
}
