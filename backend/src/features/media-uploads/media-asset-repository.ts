import { and, count, desc, eq, inArray } from 'drizzle-orm';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import { mediaAssets, type MediaAssetRow } from '../../database/schema.js';
import type { MediaPurpose } from './media-upload-rules.js';

export interface NewPendingMediaAsset {
  id: string;
  purpose: MediaPurpose;
  originalFileName: string;
  contentType: string;
  declaredSizeInBytes: number;
  originalStorageKey: string | null;
  publicStorageKey: string;
  uploadedByUserId: string;
}

export interface MediaAssetRepository {
  insertPendingMediaAsset(newMediaAsset: NewPendingMediaAsset): Promise<MediaAssetRow>;
  findMediaAssetById(mediaAssetId: string): Promise<MediaAssetRow | null>;
  findMediaAssetsByIds(mediaAssetIds: string[]): Promise<MediaAssetRow[]>;
  markMediaAssetReady(
    mediaAssetId: string,
    imageSize: { widthInPixels: number | null; heightInPixels: number | null },
  ): Promise<MediaAssetRow>;
  markMediaAssetFailed(mediaAssetId: string): Promise<void>;
  listReadyMediaAssets(filter: {
    purpose: MediaPurpose | undefined;
    limit: number;
    offset: number;
  }): Promise<{ mediaAssets: MediaAssetRow[]; totalCount: number }>;
  deleteMediaAssetById(mediaAssetId: string): Promise<void>;
}

export function createMediaAssetRepository(database: DatabaseConnection): MediaAssetRepository {
  return {
    async insertPendingMediaAsset(newMediaAsset) {
      const [insertedRow] = await database.insert(mediaAssets).values(newMediaAsset).returning();
      if (!insertedRow) {
        throw new Error('Inserting a media asset returned no row.');
      }
      return insertedRow;
    },

    async findMediaAssetById(mediaAssetId) {
      const [foundRow] = await database
        .select()
        .from(mediaAssets)
        .where(eq(mediaAssets.id, mediaAssetId));
      return foundRow ?? null;
    },

    async findMediaAssetsByIds(mediaAssetIds) {
      if (mediaAssetIds.length === 0) {
        return [];
      }
      return database.select().from(mediaAssets).where(inArray(mediaAssets.id, mediaAssetIds));
    },

    async markMediaAssetReady(mediaAssetId, imageSize) {
      const [updatedRow] = await database
        .update(mediaAssets)
        .set({
          status: 'ready',
          readyAt: new Date(),
          widthInPixels: imageSize.widthInPixels,
          heightInPixels: imageSize.heightInPixels,
        })
        .where(eq(mediaAssets.id, mediaAssetId))
        .returning();
      if (!updatedRow) {
        throw new Error(`Media asset ${mediaAssetId} does not exist.`);
      }
      return updatedRow;
    },

    async markMediaAssetFailed(mediaAssetId) {
      await database
        .update(mediaAssets)
        .set({ status: 'failed' })
        .where(eq(mediaAssets.id, mediaAssetId));
    },

    async listReadyMediaAssets({ purpose, limit, offset }) {
      const filterCondition = and(
        eq(mediaAssets.status, 'ready'),
        purpose ? eq(mediaAssets.purpose, purpose) : undefined,
      );

      const [pageRows, [countRow]] = await Promise.all([
        database
          .select()
          .from(mediaAssets)
          .where(filterCondition)
          .orderBy(desc(mediaAssets.createdAt), desc(mediaAssets.id))
          .limit(limit)
          .offset(offset),
        database.select({ totalCount: count() }).from(mediaAssets).where(filterCondition),
      ]);

      return { mediaAssets: pageRows, totalCount: countRow?.totalCount ?? 0 };
    },

    async deleteMediaAssetById(mediaAssetId) {
      await database.delete(mediaAssets).where(eq(mediaAssets.id, mediaAssetId));
    },
  };
}
