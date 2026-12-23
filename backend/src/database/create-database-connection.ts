import { drizzle } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import pg from 'pg';

import * as schema from './schema.js';

/** Works with the real Neon connection and with the throwaway in-memory database used by tests. */
export type DatabaseConnection = PgDatabase<PgQueryResultHKT, typeof schema>;

/** Opens a small connection pool. Uses the pooled Neon address, so keep the pool small. */
export function createDatabaseConnection(databaseUrl: string): DatabaseConnection {
  const connectionPool = new pg.Pool({ connectionString: databaseUrl, max: 5 });
  return drizzle(connectionPool, { schema });
}
