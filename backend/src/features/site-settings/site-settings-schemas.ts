import { z } from 'zod';

import { normalizeWhatsappNumber } from '../run-registrations/normalize-whatsapp-number.js';

/** The settings the dashboard can edit. The key of each one is the name used in the database. */
export const SITE_SETTING_KEYS = [
  'contactEmail',
  'whatsappNumber',
  'whatsappChannelUrl',
  'instagramHandle',
  'threadsHandle',
  'stravaClubUrl',
  'footerLine',
] as const;

export type SiteSettingKey = (typeof SITE_SETTING_KEYS)[number];

const webAddressSchema = z.url({ protocol: /^https?$/ }).max(500);

const socialHandleSchema = z
  .string()
  .trim()
  .transform((rawHandle) => rawHandle.replace(/^@/, ''))
  .pipe(
    z
      .string()
      .regex(/^[A-Za-z0-9._]{1,30}$/, 'may only have letters, numbers, dots and underscores'),
  );

const whatsappNumberSchema = z
  .string()
  .trim()
  .transform((rawNumber, context) => {
    const normalizedNumber = normalizeWhatsappNumber(rawNumber);
    if (!normalizedNumber) {
      context.addIssue({
        code: 'custom',
        message: 'must be an Indonesian mobile number, for example 08123456789 or +628123456789',
      });
      return z.NEVER;
    }
    return normalizedNumber;
  });

/** Every field is optional (leave it out to keep it) and null clears it. */
export const updateSiteSettingsRequestSchema = z.object({
  contactEmail: z.email().max(200).nullable().optional(),
  whatsappNumber: whatsappNumberSchema.nullable().optional(),
  whatsappChannelUrl: webAddressSchema.nullable().optional(),
  instagramHandle: socialHandleSchema.nullable().optional(),
  threadsHandle: socialHandleSchema.nullable().optional(),
  stravaClubUrl: webAddressSchema.nullable().optional(),
  footerLine: z.string().trim().min(1).max(200).nullable().optional(),
});

export type UpdateSiteSettingsRequest = z.infer<typeof updateSiteSettingsRequestSchema>;
