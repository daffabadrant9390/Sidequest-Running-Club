import { asc, eq, and, sql } from 'drizzle-orm';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import {
  legalPageSections,
  legalPages,
  type LegalPageRow,
  type LegalPageSectionRow,
} from '../../database/schema.js';
import type { LegalPageKind } from './legal-page-schemas.js';

export type NewLegalSection = typeof legalPageSections.$inferInsert;
export type LegalSectionChanges = Partial<Pick<NewLegalSection, 'title' | 'slug' | 'bodyHtml'>>;

export interface LegalPageRepository {
  findPage(kind: LegalPageKind): Promise<LegalPageRow | null>;
  savePage(
    kind: LegalPageKind,
    values: { title: string; description: string | null; published: boolean },
  ): Promise<LegalPageRow>;
  listSections(kind: LegalPageKind): Promise<LegalPageSectionRow[]>;
  findSection(kind: LegalPageKind, sectionId: string): Promise<LegalPageSectionRow | null>;
  insertSection(newSection: NewLegalSection): Promise<LegalPageSectionRow>;
  updateSection(sectionId: string, changes: LegalSectionChanges): Promise<LegalPageSectionRow>;
  deleteSection(sectionId: string): Promise<void>;
  findHighestSortOrder(kind: LegalPageKind): Promise<number>;
  saveSortOrder(orderedSectionIds: string[]): Promise<void>;
}

export function createLegalPageRepository(database: DatabaseConnection): LegalPageRepository {
  return {
    async findPage(kind) {
      const [foundPage] = await database.select().from(legalPages).where(eq(legalPages.kind, kind));
      return foundPage ?? null;
    },

    async savePage(kind, values) {
      const [savedPage] = await database
        .insert(legalPages)
        .values({ kind, ...values })
        .onConflictDoUpdate({
          target: legalPages.kind,
          set: { ...values, updatedAt: new Date() },
        })
        .returning();
      if (!savedPage) {
        throw new Error('Saving a legal page returned no row.');
      }
      return savedPage;
    },

    async listSections(kind) {
      return database
        .select()
        .from(legalPageSections)
        .where(eq(legalPageSections.pageKind, kind))
        .orderBy(asc(legalPageSections.sortOrder), asc(legalPageSections.createdAt));
    },

    async findSection(kind, sectionId) {
      const [foundSection] = await database
        .select()
        .from(legalPageSections)
        .where(and(eq(legalPageSections.pageKind, kind), eq(legalPageSections.id, sectionId)));
      return foundSection ?? null;
    },

    async insertSection(newSection) {
      const [insertedSection] = await database
        .insert(legalPageSections)
        .values(newSection)
        .returning();
      if (!insertedSection) {
        throw new Error('Inserting a legal page section returned no row.');
      }
      return insertedSection;
    },

    async updateSection(sectionId, changes) {
      const [updatedSection] = await database
        .update(legalPageSections)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(legalPageSections.id, sectionId))
        .returning();
      if (!updatedSection) {
        throw new Error(`Legal page section ${sectionId} does not exist.`);
      }
      return updatedSection;
    },

    async deleteSection(sectionId) {
      await database.delete(legalPageSections).where(eq(legalPageSections.id, sectionId));
    },

    async findHighestSortOrder(kind) {
      const [maxRow] = await database
        .select({ highest: sql<number | null>`max(${legalPageSections.sortOrder})` })
        .from(legalPageSections)
        .where(eq(legalPageSections.pageKind, kind));
      return maxRow?.highest ?? -1;
    },

    async saveSortOrder(orderedSectionIds) {
      await database.transaction(async (transaction) => {
        for (const [position, sectionId] of orderedSectionIds.entries()) {
          await transaction
            .update(legalPageSections)
            .set({ sortOrder: position })
            .where(eq(legalPageSections.id, sectionId));
        }
      });
    },
  };
}
