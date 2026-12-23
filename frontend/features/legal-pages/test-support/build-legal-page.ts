import type { LegalPageWithSections, LegalSection } from "../api/legal-page-schemas";

export function buildLegalSection(overrides: Partial<LegalSection> = {}): LegalSection {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    slug: "data-we-collect",
    title: "Data we collect",
    bodyHtml: "<p>We collect your name.</p>",
    sortOrder: 0,
    updatedAt: "2026-12-20T03:00:00.000Z",
    ...overrides,
  };
}

export function buildLegalPage(
  pageOverrides: Partial<LegalPageWithSections["page"]> = {},
  sections: LegalSection[] = [buildLegalSection()],
): LegalPageWithSections {
  return {
    page: {
      kind: "privacy-policy",
      title: "Privacy Policy",
      description: "How we handle your data.",
      published: true,
      updatedAt: "2026-12-20T03:00:00.000Z",
      ...pageOverrides,
    },
    sections,
  };
}
