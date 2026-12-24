import { asc, eq } from 'drizzle-orm';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import {
  runDistanceOptions,
  runPaceOptions,
  type RunDistanceOptionRow,
  type RunPaceOptionRow,
} from '../../database/schema.js';

export interface RunOptionRepository {
  listDistanceOptions(): Promise<RunDistanceOptionRow[]>;
  findDistanceOption(optionId: string): Promise<RunDistanceOptionRow | null>;
  findDistanceOptionByLabel(label: string): Promise<RunDistanceOptionRow | null>;
  insertDistanceOption(values: {
    amount: string;
    unit: RunDistanceOptionRow['unit'];
    label: string;
  }): Promise<RunDistanceOptionRow>;
  updateDistanceOption(
    optionId: string,
    values: { amount: string; unit: RunDistanceOptionRow['unit']; label: string },
  ): Promise<RunDistanceOptionRow>;
  deleteDistanceOption(optionId: string): Promise<void>;

  listPaceOptions(): Promise<RunPaceOptionRow[]>;
  findPaceOption(optionId: string): Promise<RunPaceOptionRow | null>;
  /** Finds a pace group by name, ignoring upper and lower case. */
  findPaceOptionByName(name: string): Promise<RunPaceOptionRow | null>;
  insertPaceOption(name: string): Promise<RunPaceOptionRow>;
  updatePaceOption(optionId: string, name: string): Promise<RunPaceOptionRow>;
  deletePaceOption(optionId: string): Promise<void>;
}

export function createRunOptionRepository(database: DatabaseConnection): RunOptionRepository {
  return {
    async listDistanceOptions() {
      return database.select().from(runDistanceOptions).orderBy(asc(runDistanceOptions.createdAt));
    },

    async findDistanceOption(optionId) {
      const [foundOption] = await database
        .select()
        .from(runDistanceOptions)
        .where(eq(runDistanceOptions.id, optionId));
      return foundOption ?? null;
    },

    async findDistanceOptionByLabel(label) {
      const [foundOption] = await database
        .select()
        .from(runDistanceOptions)
        .where(eq(runDistanceOptions.label, label));
      return foundOption ?? null;
    },

    async insertDistanceOption(values) {
      const [insertedOption] = await database.insert(runDistanceOptions).values(values).returning();
      if (!insertedOption) {
        throw new Error('Inserting a distance option returned no row.');
      }
      return insertedOption;
    },

    async updateDistanceOption(optionId, values) {
      const [updatedOption] = await database
        .update(runDistanceOptions)
        .set(values)
        .where(eq(runDistanceOptions.id, optionId))
        .returning();
      if (!updatedOption) {
        throw new Error(`Distance option ${optionId} does not exist.`);
      }
      return updatedOption;
    },

    async deleteDistanceOption(optionId) {
      await database.delete(runDistanceOptions).where(eq(runDistanceOptions.id, optionId));
    },

    async listPaceOptions() {
      return database.select().from(runPaceOptions).orderBy(asc(runPaceOptions.createdAt));
    },

    async findPaceOption(optionId) {
      const [foundOption] = await database
        .select()
        .from(runPaceOptions)
        .where(eq(runPaceOptions.id, optionId));
      return foundOption ?? null;
    },

    async findPaceOptionByName(name) {
      const allOptions = await database.select().from(runPaceOptions);
      const lowerCaseName = name.toLowerCase();
      return allOptions.find((option) => option.name.toLowerCase() === lowerCaseName) ?? null;
    },

    async insertPaceOption(name) {
      const [insertedOption] = await database.insert(runPaceOptions).values({ name }).returning();
      if (!insertedOption) {
        throw new Error('Inserting a pace option returned no row.');
      }
      return insertedOption;
    },

    async updatePaceOption(optionId, name) {
      const [updatedOption] = await database
        .update(runPaceOptions)
        .set({ name })
        .where(eq(runPaceOptions.id, optionId))
        .returning();
      if (!updatedOption) {
        throw new Error(`Pace option ${optionId} does not exist.`);
      }
      return updatedOption;
    },

    async deletePaceOption(optionId) {
      await database.delete(runPaceOptions).where(eq(runPaceOptions.id, optionId));
    },
  };
}
