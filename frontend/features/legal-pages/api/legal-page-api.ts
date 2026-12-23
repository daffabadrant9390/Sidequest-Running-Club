import { requestJson, requestNoContent } from "@/lib/api/request-json";

import {
  legalPageResponseSchema,
  legalPageWithSectionsSchema,
  legalSectionListResponseSchema,
  legalSectionResponseSchema,
  type LegalPage,
  type LegalPageKind,
  type LegalPageWithSections,
  type LegalSection,
} from "./legal-page-schemas";

export interface LegalPageDetailsRequestBody {
  title: string;
  description: string | null;
  published: boolean;
}

export interface LegalSectionRequestBody {
  title: string;
  /** Left out, the backend makes one from the title. */
  slug?: string;
  bodyHtml: string;
}

export async function getLegalPage(kind: LegalPageKind): Promise<LegalPageWithSections> {
  return requestJson({
    path: `/api/legal-pages/${kind}`,
    responseSchema: legalPageWithSectionsSchema,
  });
}

export async function saveLegalPageDetails(
  kind: LegalPageKind,
  body: LegalPageDetailsRequestBody,
): Promise<LegalPage> {
  const { page } = await requestJson({
    path: `/api/legal-pages/${kind}`,
    method: "PUT",
    body,
    responseSchema: legalPageResponseSchema,
  });
  return page;
}

export async function createLegalSection(
  kind: LegalPageKind,
  body: LegalSectionRequestBody,
): Promise<LegalSection> {
  const { section } = await requestJson({
    path: `/api/legal-pages/${kind}/sections`,
    method: "POST",
    body,
    responseSchema: legalSectionResponseSchema,
  });
  return section;
}

export async function updateLegalSection(
  kind: LegalPageKind,
  sectionId: string,
  body: Partial<LegalSectionRequestBody>,
): Promise<LegalSection> {
  const { section } = await requestJson({
    path: `/api/legal-pages/${kind}/sections/${sectionId}`,
    method: "PATCH",
    body,
    responseSchema: legalSectionResponseSchema,
  });
  return section;
}

export async function deleteLegalSection(kind: LegalPageKind, sectionId: string): Promise<void> {
  await requestNoContent({
    path: `/api/legal-pages/${kind}/sections/${sectionId}`,
    method: "DELETE",
  });
}

/** Saves the new order. The list must hold every section exactly once. */
export async function reorderLegalSections(
  kind: LegalPageKind,
  sectionIds: string[],
): Promise<LegalSection[]> {
  const { sections } = await requestJson({
    path: `/api/legal-pages/${kind}/sections/order`,
    method: "PUT",
    body: { sectionIds },
    responseSchema: legalSectionListResponseSchema,
  });
  return sections;
}
