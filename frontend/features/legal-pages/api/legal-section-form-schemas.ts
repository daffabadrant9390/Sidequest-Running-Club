import { z } from "zod";

import type { LegalSection } from "./legal-page-schemas";

function hasReadableText(html: string): boolean {
  return (
    html
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ")
      .trim() !== ""
  );
}

export const legalSectionFormSchema = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(140, "Use at most 140 characters."),
  slug: z
    .string()
    .trim()
    .max(80, "Use at most 80 characters.")
    .refine(
      (slug) => slug === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),
      "Use lowercase letters, numbers and single hyphens, for example data-we-collect.",
    ),
  bodyHtml: z.string().refine(hasReadableText, "Write the text of this section."),
});

export type LegalSectionFormValues = z.infer<typeof legalSectionFormSchema>;

export function toLegalSectionFormValues(section?: LegalSection): LegalSectionFormValues {
  return {
    title: section?.title ?? "",
    slug: section?.slug ?? "",
    bodyHtml: section?.bodyHtml ?? "",
  };
}

export const legalPageDetailsFormSchema = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(120, "Use at most 120 characters."),
  description: z.string().trim().max(600, "Use at most 600 characters."),
  published: z.boolean(),
});

export type LegalPageDetailsFormValues = z.infer<typeof legalPageDetailsFormSchema>;
