import { and, asc, count, eq, inArray, or, sql } from 'drizzle-orm';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import { heroSlides, type HeroSlideRow } from '../../database/schema.js';
import type { HeroSlideVisibilityFilter } from './hero-slide-schemas.js';

export type NewHeroSlide = typeof heroSlides.$inferInsert;
export type HeroSlideChanges = Partial<Omit<NewHeroSlide, 'id' | 'createdAt'>>;

export interface HeroSlideRepository {
  insertSlide(newSlide: NewHeroSlide): Promise<HeroSlideRow>;
  findSlideById(slideId: string): Promise<HeroSlideRow | null>;
  updateSlide(slideId: string, changes: HeroSlideChanges): Promise<HeroSlideRow>;
  deleteSlide(slideId: string): Promise<void>;
  listSlides(filter: { visibility: HeroSlideVisibilityFilter }): Promise<HeroSlideRow[]>;
  countSlides(): Promise<number>;
  countActiveSlides(): Promise<number>;
  findHighestSortOrder(): Promise<number>;
  saveSortOrder(orderedSlideIds: string[]): Promise<void>;
  findSlidesUsingMediaAsset(mediaAssetId: string): Promise<{ id: string; headline: string }[]>;
}

export function createHeroSlideRepository(database: DatabaseConnection): HeroSlideRepository {
  return {
    async insertSlide(newSlide) {
      const [insertedSlide] = await database.insert(heroSlides).values(newSlide).returning();
      if (!insertedSlide) {
        throw new Error('Inserting a hero slide returned no row.');
      }
      return insertedSlide;
    },

    async findSlideById(slideId) {
      const [foundSlide] = await database
        .select()
        .from(heroSlides)
        .where(eq(heroSlides.id, slideId));
      return foundSlide ?? null;
    },

    async updateSlide(slideId, changes) {
      const [updatedSlide] = await database
        .update(heroSlides)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(heroSlides.id, slideId))
        .returning();
      if (!updatedSlide) {
        throw new Error(`Hero slide ${slideId} does not exist.`);
      }
      return updatedSlide;
    },

    async deleteSlide(slideId) {
      await database.delete(heroSlides).where(eq(heroSlides.id, slideId));
    },

    async listSlides({ visibility }) {
      return database
        .select()
        .from(heroSlides)
        .where(visibility === 'all' ? undefined : eq(heroSlides.active, visibility === 'shown'))
        .orderBy(asc(heroSlides.sortOrder), asc(heroSlides.createdAt));
    },

    async countSlides() {
      const [countRow] = await database.select({ totalCount: count() }).from(heroSlides);
      return countRow?.totalCount ?? 0;
    },

    async countActiveSlides() {
      const [countRow] = await database
        .select({ activeCount: count() })
        .from(heroSlides)
        .where(eq(heroSlides.active, true));
      return countRow?.activeCount ?? 0;
    },

    async findHighestSortOrder() {
      const [maxRow] = await database
        .select({ highest: sql<number | null>`max(${heroSlides.sortOrder})` })
        .from(heroSlides);
      return maxRow?.highest ?? -1;
    },

    async saveSortOrder(orderedSlideIds) {
      await database.transaction(async (transaction) => {
        for (const [position, slideId] of orderedSlideIds.entries()) {
          await transaction
            .update(heroSlides)
            .set({ sortOrder: position })
            .where(and(inArray(heroSlides.id, [slideId])));
        }
      });
    },

    async findSlidesUsingMediaAsset(mediaAssetId) {
      return database
        .select({ id: heroSlides.id, headline: heroSlides.headline })
        .from(heroSlides)
        .where(
          or(
            eq(heroSlides.desktopMediaId, mediaAssetId),
            eq(heroSlides.mobileMediaId, mediaAssetId),
          ),
        );
    },
  };
}
