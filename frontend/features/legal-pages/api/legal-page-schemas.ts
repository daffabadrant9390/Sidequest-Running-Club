import { z } from "zod";

export const LEGAL_PAGE_KINDS = ["privacy-policy", "terms-and-conditions"] as const;
export type LegalPageKind = (typeof LEGAL_PAGE_KINDS)[number];

export const LEGAL_PAGE_LABELS: Record<LegalPageKind, string> = {
  "privacy-policy": "Privacy Policy",
  "terms-and-conditions": "Terms and Conditions",
};

/** The address of each page on the public website. */
export const LEGAL_PAGE_PATHS: Record<LegalPageKind, string> = {
  "privacy-policy": "/privacy-policy",
  "terms-and-conditions": "/terms-and-conditions",
};

export const legalSectionSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  bodyHtml: z.string(),
  sortOrder: z.number(),
  updatedAt: z.string(),
});

export const legalPageSchema = z.object({
  kind: z.enum(LEGAL_PAGE_KINDS),
  title: z.string(),
  description: z.string().nullable(),
  published: z.boolean(),
  updatedAt: z.string().nullable(),
});

export const legalPageWithSectionsSchema = z.object({
  page: legalPageSchema,
  sections: z.array(legalSectionSchema),
});

export const legalPageResponseSchema = z.object({ page: legalPageSchema });
export const legalSectionResponseSchema = z.object({ section: legalSectionSchema });
export const legalSectionListResponseSchema = z.object({ sections: z.array(legalSectionSchema) });
export const publicLegalPageResponseSchema = z.object({
  legalPage: legalPageWithSectionsSchema.nullable(),
});

export type LegalSection = z.infer<typeof legalSectionSchema>;
export type LegalPage = z.infer<typeof legalPageSchema>;
export type LegalPageWithSections = z.infer<typeof legalPageWithSectionsSchema>;
