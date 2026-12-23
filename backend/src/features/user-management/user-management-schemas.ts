import { z } from 'zod';

import { userRoleEnum } from '../../database/schema.js';
import { normalizePhoneNumber } from './normalize-phone-number.js';

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(200));
const displayNameSchema = z.string().trim().min(1).max(100);
const roleSchema = z.enum(userRoleEnum.enumValues);
const temporaryPasswordSchema = z.string().min(12, 'must be at least 12 characters').max(200);

const phoneNumberSchema = z
  .string()
  .trim()
  .transform((rawNumber, context) => {
    const normalizedNumber = normalizePhoneNumber(rawNumber);
    if (!normalizedNumber) {
      context.addIssue({
        code: 'custom',
        message: 'must be a valid phone number that starts with the country code, for example +62',
      });
      return z.NEVER;
    }
    return normalizedNumber;
  });

export const createUserRequestSchema = z.object({
  displayName: displayNameSchema,
  email: emailSchema,
  phoneNumber: phoneNumberSchema.nullish(),
  role: roleSchema,
  temporaryPassword: temporaryPasswordSchema,
});

export const updateUserRequestSchema = z.object({
  displayName: displayNameSchema.optional(),
  email: emailSchema.optional(),
  phoneNumber: phoneNumberSchema.nullable().optional(),
  role: roleSchema.optional(),
});

export const resetPasswordRequestSchema = z.object({
  temporaryPassword: temporaryPasswordSchema,
});

export const userIdParametersSchema = z.object({ userId: z.uuid() });

export const listUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: roleSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

export type CreateUserRequest = z.infer<typeof createUserRequestSchema>;
export type UpdateUserRequest = z.infer<typeof updateUserRequestSchema>;
