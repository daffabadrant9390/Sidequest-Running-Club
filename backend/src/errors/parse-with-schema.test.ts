import { z } from 'zod';

import { ValidationFailedError } from './application-error.js';
import { parseWithSchema } from './parse-with-schema.js';

describe('parseWithSchema', () => {
  const personSchema = z.object({ email: z.email(), age: z.number().int() });

  it('returns the parsed value when the input is valid', () => {
    expect(parseWithSchema(personSchema, { email: 'a@example.test', age: 30 })).toEqual({
      email: 'a@example.test',
      age: 30,
    });
  });

  it('throws a validation error that names the wrong fields', () => {
    expect(() => parseWithSchema(personSchema, { email: 'nope', age: 1.5 })).toThrow(
      ValidationFailedError,
    );
    expect(() => parseWithSchema(personSchema, { email: 'nope', age: 1.5 })).toThrow(/email/);
    expect(() => parseWithSchema(personSchema, { email: 'nope', age: 1.5 })).toThrow(/age/);
  });

  it('describes a problem with the whole input when there is no field path', () => {
    expect(() => parseWithSchema(z.string(), 42)).toThrow(/expected string/i);
  });
});
