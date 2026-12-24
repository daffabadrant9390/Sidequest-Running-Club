import { z } from 'zod';

import { registrationStatusEnum } from '../../database/schema.js';
import { normalizeWhatsappNumber } from './normalize-whatsapp-number.js';

const whatsappNumberSchema = z
  .string()
  .trim()
  .min(1)
  .max(30)
  .transform((rawNumber, context) => {
    const normalizedNumber = normalizeWhatsappNumber(rawNumber);
    if (!normalizedNumber) {
      context.addIssue({
        code: 'custom',
        message: 'must be a valid number with its country code, for example +628123456789',
      });
      return z.NEVER;
    }
    return normalizedNumber;
  });

const instagramHandleSchema = z
  .string()
  .trim()
  .transform((rawHandle) => rawHandle.replace(/^@/, ''))
  .pipe(
    z
      .string()
      .regex(/^[A-Za-z0-9._]{1,30}$/, 'may only have letters, numbers, dots and underscores'),
  );

export const submitRegistrationRequestSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email())
    .transform((rawEmail) => rawEmail.toLowerCase()),
  whatsappNumber: whatsappNumberSchema,
  instagramHandle: instagramHandleSchema.nullish(),
  distance: z.string().trim().min(1).max(30).nullish(),
  paceGroup: z.string().trim().min(1).max(30).nullish(),
  isFirstTime: z.boolean(),
  note: z.string().trim().max(500).nullish(),
});

export const listRegistrationsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  runnerType: z.enum(['first-timers', 'returning']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});

export const registrationParametersSchema = z.object({
  runId: z.uuid(),
  registrationId: z.uuid(),
});

export const updateRegistrationStatusRequestSchema = z.object({
  status: z.enum(registrationStatusEnum.enumValues),
});

export type SubmitRegistrationRequest = z.infer<typeof submitRegistrationRequestSchema>;
