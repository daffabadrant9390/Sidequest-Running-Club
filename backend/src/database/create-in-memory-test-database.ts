import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

import type { DatabaseConnection } from './create-database-connection.js';
import * as schema from './schema.js';

/**
 * A throwaway Postgres that lives in memory. Used only by tests, so tests never touch Neon.
 * It applies the same migration files that are applied to the real database.
 */
export async function createInMemoryTestDatabase(): Promise<DatabaseConnection> {
  const inMemoryPostgres = new PGlite();
  const testDatabase = drizzle(inMemoryPostgres, { schema });
  await migrate(testDatabase, { migrationsFolder: './drizzle' });
  return testDatabase;
}
