import { inArray, sql } from 'drizzle-orm';

import type { DatabaseConnection } from '../../database/create-database-connection.js';
import { siteSettings, type SiteSettingRow } from '../../database/schema.js';

export interface SiteSettingsRepository {
  findAllSettings(): Promise<SiteSettingRow[]>;
  saveSettings(changes: {
    settingsToSet: [string, string][];
    keysToClear: string[];
  }): Promise<void>;
}

export function createSiteSettingsRepository(database: DatabaseConnection): SiteSettingsRepository {
  return {
    async findAllSettings() {
      return database.select().from(siteSettings);
    },

    async saveSettings({ settingsToSet, keysToClear }) {
      await database.transaction(async (transaction) => {
        for (const [key, value] of settingsToSet) {
          await transaction
            .insert(siteSettings)
            .values({ key, value })
            .onConflictDoUpdate({
              target: siteSettings.key,
              set: { value, updatedAt: sql`now()` },
            });
        }
        if (keysToClear.length > 0) {
          await transaction.delete(siteSettings).where(inArray(siteSettings.key, keysToClear));
        }
      });
    },
  };
}
