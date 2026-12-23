import type { LegalPageRow, LegalPageSectionRow } from '../../database/schema.js';
import {
  ConflictError,
  ResourceNotFoundError,
  ValidationFailedError,
} from '../../errors/application-error.js';
import type { LegalPageRepository } from './legal-page-repository.js';
import {
  DEFAULT_LEGAL_PAGE_TITLES,
  MAX_LEGAL_SECTIONS_PER_PAGE,
  type CreateLegalSectionRequest,
  type LegalPageKind,
  type SaveLegalPageDetailsRequest,
  type UpdateLegalSectionRequest,
} from './legal-page-schemas.js';
import { buildSlugFromTitle, extractPlainText, sanitizeRichTextHtml } from './rich-text.js';

export interface LegalSectionResponse {
  id: string;
  slug: string;
  title: string;
  bodyHtml: string;
  sortOrder: number;
  updatedAt: string;
}

export interface LegalPageResponse {
  kind: LegalPageKind;
  title: string;
  description: string | null;
  published: boolean;
  /** The last time the details or a section changed. Null while nothing was ever saved. */
  updatedAt: string | null;
}

export interface LegalPageWithSections {
  page: LegalPageResponse;
  sections: LegalSectionResponse[];
}

export interface LegalPageService {
  getPageForDashboard(kind: LegalPageKind): Promise<LegalPageWithSections>;
  /** The page visitors see, or null when it is not published or has no sections yet. */
  getPublishedPage(kind: LegalPageKind): Promise<LegalPageWithSections | null>;
  saveDetails(kind: LegalPageKind, input: SaveLegalPageDetailsRequest): Promise<LegalPageResponse>;
  createSection(
    kind: LegalPageKind,
    input: CreateLegalSectionRequest,
  ): Promise<LegalSectionResponse>;
  updateSection(
    kind: LegalPageKind,
    sectionId: string,
    input: UpdateLegalSectionRequest,
  ): Promise<LegalSectionResponse>;
  deleteSection(kind: LegalPageKind, sectionId: string): Promise<void>;
  reorderSections(
    kind: LegalPageKind,
    orderedSectionIds: string[],
  ): Promise<LegalSectionResponse[]>;
}

function toSectionResponse(sectionRow: LegalPageSectionRow): LegalSectionResponse {
  return {
    id: sectionRow.id,
    slug: sectionRow.slug,
    title: sectionRow.title,
    bodyHtml: sectionRow.bodyHtml,
    sortOrder: sectionRow.sortOrder,
    updatedAt: sectionRow.updatedAt.toISOString(),
  };
}

function toPageResponse(
  kind: LegalPageKind,
  pageRow: LegalPageRow | null,
  sectionRows: LegalPageSectionRow[],
): LegalPageResponse {
  const changeTimes = [
    ...(pageRow ? [pageRow.updatedAt.getTime()] : []),
    ...sectionRows.map((sectionRow) => sectionRow.updatedAt.getTime()),
  ];
  return {
    kind,
    title: pageRow?.title ?? DEFAULT_LEGAL_PAGE_TITLES[kind],
    description: pageRow?.description ?? null,
    published: pageRow?.published ?? false,
    updatedAt: changeTimes.length > 0 ? new Date(Math.max(...changeTimes)).toISOString() : null,
  };
}

export function createLegalPageService(dependencies: {
  legalPageRepository: LegalPageRepository;
}): LegalPageService {
  const { legalPageRepository } = dependencies;

  const readPage = async (kind: LegalPageKind): Promise<LegalPageWithSections> => {
    const [pageRow, sectionRows] = await Promise.all([
      legalPageRepository.findPage(kind),
      legalPageRepository.listSections(kind),
    ]);
    return {
      page: toPageResponse(kind, pageRow, sectionRows),
      sections: sectionRows.map(toSectionResponse),
    };
  };

  const cleanBody = (bodyHtml: string): string => {
    const cleanedHtml = sanitizeRichTextHtml(bodyHtml);
    if (extractPlainText(cleanedHtml) === '') {
      throw new ValidationFailedError('bodyHtml: write the text of this section.');
    }
    return cleanedHtml;
  };

  const pickFreeSlug = async (
    kind: LegalPageKind,
    wantedSlug: string,
    sectionIdToIgnore?: string,
  ): Promise<string> => {
    const takenSlugs = new Set(
      (await legalPageRepository.listSections(kind))
        .filter((sectionRow) => sectionRow.id !== sectionIdToIgnore)
        .map((sectionRow) => sectionRow.slug),
    );
    if (!takenSlugs.has(wantedSlug)) {
      return wantedSlug;
    }
    let suffix = 2;
    while (takenSlugs.has(`${wantedSlug}-${suffix}`)) {
      suffix += 1;
    }
    return `${wantedSlug}-${suffix}`;
  };

  const findSectionOrThrow = async (kind: LegalPageKind, sectionId: string) => {
    const sectionRow = await legalPageRepository.findSection(kind, sectionId);
    if (!sectionRow) {
      throw new ResourceNotFoundError('LEGAL_SECTION_NOT_FOUND', 'This section does not exist.');
    }
    return sectionRow;
  };

  return {
    getPageForDashboard: readPage,

    async getPublishedPage(kind) {
      const legalPage = await readPage(kind);
      if (!legalPage.page.published || legalPage.sections.length === 0) {
        return null;
      }
      return legalPage;
    },

    async saveDetails(kind, input) {
      const savedRow = await legalPageRepository.savePage(kind, input);
      const sectionRows = await legalPageRepository.listSections(kind);
      return toPageResponse(kind, savedRow, sectionRows);
    },

    async createSection(kind, input) {
      const existingSections = await legalPageRepository.listSections(kind);
      if (existingSections.length >= MAX_LEGAL_SECTIONS_PER_PAGE) {
        throw new ValidationFailedError(
          `A page can have at most ${MAX_LEGAL_SECTIONS_PER_PAGE} sections.`,
        );
      }
      const bodyHtml = cleanBody(input.bodyHtml);
      let slug: string;
      if (input.slug !== undefined) {
        if (existingSections.some((sectionRow) => sectionRow.slug === input.slug)) {
          throw new ConflictError('LEGAL_SLUG_TAKEN', 'Another section already uses this slug.');
        }
        slug = input.slug;
      } else {
        slug = await pickFreeSlug(kind, buildSlugFromTitle(input.title));
      }
      const sortOrder = (await legalPageRepository.findHighestSortOrder(kind)) + 1;
      const insertedRow = await legalPageRepository.insertSection({
        pageKind: kind,
        slug,
        title: input.title,
        bodyHtml,
        sortOrder,
      });
      return toSectionResponse(insertedRow);
    },

    async updateSection(kind, sectionId, input) {
      await findSectionOrThrow(kind, sectionId);
      if (input.slug !== undefined) {
        const sections = await legalPageRepository.listSections(kind);
        if (sections.some((row) => row.id !== sectionId && row.slug === input.slug)) {
          throw new ConflictError('LEGAL_SLUG_TAKEN', 'Another section already uses this slug.');
        }
      }
      const updatedRow = await legalPageRepository.updateSection(sectionId, {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.bodyHtml !== undefined ? { bodyHtml: cleanBody(input.bodyHtml) } : {}),
      });
      return toSectionResponse(updatedRow);
    },

    async deleteSection(kind, sectionId) {
      await findSectionOrThrow(kind, sectionId);
      await legalPageRepository.deleteSection(sectionId);
    },

    async reorderSections(kind, orderedSectionIds) {
      const currentIds = (await legalPageRepository.listSections(kind)).map((row) => row.id);
      const sameSections =
        orderedSectionIds.length === currentIds.length &&
        new Set(orderedSectionIds).size === currentIds.length &&
        orderedSectionIds.every((sectionId) => currentIds.includes(sectionId));
      if (!sameSections) {
        throw new ValidationFailedError('sectionIds: must list every section exactly once.');
      }
      await legalPageRepository.saveSortOrder(orderedSectionIds);
      return (await legalPageRepository.listSections(kind)).map(toSectionResponse);
    },
  };
}
