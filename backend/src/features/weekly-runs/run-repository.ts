import { and, asc, count, desc, eq, gte, inArray, lt, or } from 'drizzle-orm';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import { registrations, runs, type RunRow } from '../../database/schema.js';

export type NewRun = typeof runs.$inferInsert;
export type RunChanges = Partial<Omit<NewRun, 'id' | 'createdAt'>>;

export interface RunRepository {
  insertRun(newRun: NewRun): Promise<RunRow>;
  findRunById(runId: string): Promise<RunRow | null>;
  findRunBySlug(slug: string): Promise<RunRow | null>;
  updateRun(runId: string, changes: RunChanges): Promise<RunRow>;
  listRuns(filter: {
    status: RunRow['status'] | undefined;
    timeframe: 'upcoming' | 'past' | undefined;
    todayInJakarta: string;
    limit: number;
    offset: number;
  }): Promise<{ runs: RunRow[]; totalCount: number }>;
  findNextPublishedRun(todayInJakarta: string): Promise<RunRow | null>;
  listPublishedRuns(filter: {
    limit: number;
    offset: number;
  }): Promise<{ runs: RunRow[]; totalCount: number }>;
  countRegisteredRunnersByRunId(runIds: string[]): Promise<Map<string, number>>;
  findRunsUsingMediaAsset(mediaAssetId: string): Promise<{ id: string; title: string }[]>;
}

export function createRunRepository(database: DatabaseConnection): RunRepository {
  return {
    async insertRun(newRun) {
      const [insertedRun] = await database.insert(runs).values(newRun).returning();
      if (!insertedRun) {
        throw new Error('Inserting a run returned no row.');
      }
      return insertedRun;
    },

    async findRunById(runId) {
      const [foundRun] = await database.select().from(runs).where(eq(runs.id, runId));
      return foundRun ?? null;
    },

    async findRunBySlug(slug) {
      const [foundRun] = await database.select().from(runs).where(eq(runs.slug, slug));
      return foundRun ?? null;
    },

    async updateRun(runId, changes) {
      const [updatedRun] = await database
        .update(runs)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(runs.id, runId))
        .returning();
      if (!updatedRun) {
        throw new Error(`Run ${runId} does not exist.`);
      }
      return updatedRun;
    },

    async listRuns({ status, timeframe, todayInJakarta, limit, offset }) {
      const filterCondition = and(
        status ? eq(runs.status, status) : undefined,
        timeframe === 'upcoming' ? gte(runs.runDate, todayInJakarta) : undefined,
        timeframe === 'past' ? lt(runs.runDate, todayInJakarta) : undefined,
      );
      const sortOrder =
        timeframe === 'upcoming'
          ? [asc(runs.runDate), asc(runs.kumpulTime)]
          : [desc(runs.runDate), desc(runs.kumpulTime)];

      const [pageRows, [countRow]] = await Promise.all([
        database
          .select()
          .from(runs)
          .where(filterCondition)
          .orderBy(...sortOrder)
          .limit(limit)
          .offset(offset),
        database.select({ totalCount: count() }).from(runs).where(filterCondition),
      ]);
      return { runs: pageRows, totalCount: countRow?.totalCount ?? 0 };
    },

    async findNextPublishedRun(todayInJakarta) {
      const [nextRun] = await database
        .select()
        .from(runs)
        .where(and(eq(runs.status, 'published'), gte(runs.runDate, todayInJakarta)))
        .orderBy(asc(runs.runDate), asc(runs.kumpulTime))
        .limit(1);
      return nextRun ?? null;
    },

    async listPublishedRuns({ limit, offset }) {
      const publishedCondition = eq(runs.status, 'published');
      const [pageRows, [countRow]] = await Promise.all([
        database
          .select()
          .from(runs)
          .where(publishedCondition)
          .orderBy(desc(runs.runDate), desc(runs.kumpulTime))
          .limit(limit)
          .offset(offset),
        database.select({ totalCount: count() }).from(runs).where(publishedCondition),
      ]);
      return { runs: pageRows, totalCount: countRow?.totalCount ?? 0 };
    },

    async countRegisteredRunnersByRunId(runIds) {
      const registeredCountByRunId = new Map<string, number>();
      if (runIds.length === 0) {
        return registeredCountByRunId;
      }
      const countRows = await database
        .select({ runId: registrations.runId, registeredCount: count() })
        .from(registrations)
        .where(and(inArray(registrations.runId, runIds), eq(registrations.status, 'registered')))
        .groupBy(registrations.runId);
      for (const countRow of countRows) {
        registeredCountByRunId.set(countRow.runId, countRow.registeredCount);
      }
      return registeredCountByRunId;
    },

    async findRunsUsingMediaAsset(mediaAssetId) {
      return database
        .select({ id: runs.id, title: runs.title })
        .from(runs)
        .where(
          or(
            eq(runs.bannerMediaId, mediaAssetId),
            eq(runs.meetingMapMediaId, mediaAssetId),
            eq(runs.routeMapMediaId, mediaAssetId),
          ),
        );
    },
  };
}
