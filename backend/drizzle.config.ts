import { defineConfig } from 'drizzle-kit';

// Migrations use the direct (non-pooled) connection string.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env['DIRECT_URL'] ?? '' },
});
