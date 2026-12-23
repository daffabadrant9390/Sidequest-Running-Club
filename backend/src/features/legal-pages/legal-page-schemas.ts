import { z } from 'zod';

export const LEGAL_PAGE_KINDS = ['privacy-policy', 'terms-and-conditions'] as const;
export type LegalPageKind = (typeof LEGAL_PAGE_KINDS)[number];

export const DEFAULT_LEGAL_PAGE_TITLES: Record<LegalPageKind, string> = {
  'privacy-policy': 'Privacy Policy',
  'terms-and-conditions': 'Terms and Conditions',
};

export const MAX_LEGAL_SECTIONS_PER_PAGE = 40;

export const legalPageKindParametersSchema = z.object({ kind: z.enum(LEGAL_PAGE_KINDS) });
export const legalSectionParametersSchema = legalPageKindParametersSchema.extend({
  sectionId: z.uuid(),
});

export const saveLegalPageDetailsRequestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(600).nullable(),
  published: z.boolean(),
});

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'use lowercase letters, numbers and single hyphens');

const sectionFieldsSchema = z.object({
  title: z.string().trim().min(1).max(140),
  slug: slugSchema,
  bodyHtml: z.string().max(60_000),
});

export const createLegalSectionRequestSchema = sectionFieldsSchema
  .partial()
  .required({ title: true, bodyHtml: true });
export const updateLegalSectionRequestSchema = sectionFieldsSchema.partial();

export const reorderLegalSectionsRequestSchema = z.object({
  sectionIds: z.array(z.uuid()).min(1).max(MAX_LEGAL_SECTIONS_PER_PAGE),
});

export type SaveLegalPageDetailsRequest = z.infer<typeof saveLegalPageDetailsRequestSchema>;
export type CreateLegalSectionRequest = z.infer<typeof createLegalSectionRequestSchema>;
export type UpdateLegalSectionRequest = z.infer<typeof updateLegalSectionRequestSchema>;
