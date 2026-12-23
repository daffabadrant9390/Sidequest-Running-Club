import { and, asc, count, desc, eq, inArray, sql } from 'drizzle-orm';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import { galleryItems, mediaAssets, type GalleryItemRow } from '../../database/schema.js';
import type { GalleryVisibilityFilter } from './gallery-schemas.js';

export type NewGalleryItem = typeof galleryItems.$inferInsert;
export type GalleryItemChanges = Partial<Omit<NewGalleryItem, 'id' | 'createdAt' | 'mediaId'>>;

export interface GalleryRepository {
  insertItem(newItem: NewGalleryItem): Promise<GalleryItemRow>;
  findItemById(itemId: string): Promise<GalleryItemRow | null>;
  updateItem(itemId: string, changes: GalleryItemChanges): Promise<GalleryItemRow>;
  deleteItem(itemId: string): Promise<void>;
  listItems(filter: {
    tag: string | undefined;
    visibility: GalleryVisibilityFilter;
    limit: number;
    offset: number;
  }): Promise<{ items: GalleryItemRow[]; totalCount: number }>;
  /** Every tag in use with how many items carry it. */
  listTagCounts(filter: { publishedOnly: boolean }): Promise<{ tag: string; itemCount: number }[]>;
  /** Item counts split into photos and videos. */
  countItemsByMediaKind(): Promise<{
    photoCount: number;
    videoCount: number;
    shownCount: number;
    hiddenCount: number;
  }>;
  findLowestSortOrder(): Promise<number>;
  saveSortOrder(orderedItemIds: string[]): Promise<void>;
  findItemsUsingMediaAsset(mediaAssetId: string): Promise<{ id: string; caption: string | null }[]>;
}

export function createGalleryRepository(database: DatabaseConnection): GalleryRepository {
  return {
    async insertItem(newItem) {
      const [insertedItem] = await database.insert(galleryItems).values(newItem).returning();
      if (!insertedItem) {
        throw new Error('Inserting a gallery item returned no row.');
      }
      return insertedItem;
    },

    async findItemById(itemId) {
      const [foundItem] = await database
        .select()
        .from(galleryItems)
        .where(eq(galleryItems.id, itemId));
      return foundItem ?? null;
    },

    async updateItem(itemId, changes) {
      const [updatedItem] = await database
        .update(galleryItems)
        .set(changes)
        .where(eq(galleryItems.id, itemId))
        .returning();
      if (!updatedItem) {
        throw new Error(`Gallery item ${itemId} does not exist.`);
      }
      return updatedItem;
    },

    async deleteItem(itemId) {
      await database.delete(galleryItems).where(eq(galleryItems.id, itemId));
    },

    async listItems({ tag, visibility, limit, offset }) {
      const filterCondition = and(
        tag ? eq(galleryItems.tag, tag) : undefined,
        visibility === 'all' ? undefined : eq(galleryItems.published, visibility === 'shown'),
      );
      const [pageRows, [countRow]] = await Promise.all([
        database
          .select()
          .from(galleryItems)
          .where(filterCondition)
          .orderBy(asc(galleryItems.sortOrder), desc(galleryItems.createdAt))
          .limit(limit)
          .offset(offset),
        database.select({ totalCount: count() }).from(galleryItems).where(filterCondition),
      ]);
      return { items: pageRows, totalCount: countRow?.totalCount ?? 0 };
    },

    async listTagCounts({ publishedOnly }) {
      return database
        .select({ tag: galleryItems.tag, itemCount: count() })
        .from(galleryItems)
        .where(publishedOnly ? eq(galleryItems.published, true) : undefined)
        .groupBy(galleryItems.tag)
        .orderBy(asc(galleryItems.tag));
    },

    async countItemsByMediaKind() {
      const [countRow] = await database
        .select({
          photoCount: sql<number>`count(*) filter (where ${mediaAssets.purpose} = 'gallery-photo')::int`,
          videoCount: sql<number>`count(*) filter (where ${mediaAssets.purpose} = 'gallery-video')::int`,
          shownCount: sql<number>`count(*) filter (where ${galleryItems.published})::int`,
          hiddenCount: sql<number>`count(*) filter (where not ${galleryItems.published})::int`,
        })
        .from(galleryItems)
        .innerJoin(mediaAssets, eq(mediaAssets.id, galleryItems.mediaId));
      // An aggregate query always answers with one row; the fallback only satisfies the types.
      return countRow ?? { photoCount: 0, videoCount: 0, shownCount: 0, hiddenCount: 0 };
    },

    async findLowestSortOrder() {
      const [minRow] = await database
        .select({ lowest: sql<number | null>`min(${galleryItems.sortOrder})` })
        .from(galleryItems);
      return minRow?.lowest ?? 0;
    },

    async saveSortOrder(orderedItemIds) {
      await database.transaction(async (transaction) => {
        for (const [position, itemId] of orderedItemIds.entries()) {
          await transaction
            .update(galleryItems)
            .set({ sortOrder: position })
            .where(inArray(galleryItems.id, [itemId]));
        }
      });
    },

    async findItemsUsingMediaAsset(mediaAssetId) {
      return database
        .select({ id: galleryItems.id, caption: galleryItems.caption })
        .from(galleryItems)
        .where(eq(galleryItems.mediaId, mediaAssetId));
    },
  };
}
