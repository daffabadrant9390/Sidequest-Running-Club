import type { SiteSettingsRepository } from './site-settings-repository.js';
import {
  SITE_SETTING_KEYS,
  type SiteSettingKey,
  type UpdateSiteSettingsRequest,
} from './site-settings-schemas.js';

/** Every setting by name. A setting nobody has filled in is null. */
export type SiteSettingsResponse = Record<SiteSettingKey, string | null>;

export interface SiteSettingsService {
  getSettings(): Promise<SiteSettingsResponse>;
  updateSettings(changes: UpdateSiteSettingsRequest): Promise<SiteSettingsResponse>;
}

export function createSiteSettingsService(dependencies: {
  siteSettingsRepository: SiteSettingsRepository;
}): SiteSettingsService {
  const { siteSettingsRepository } = dependencies;

  const readSettings = async (): Promise<SiteSettingsResponse> => {
    const storedValueByKey = new Map(
      (await siteSettingsRepository.findAllSettings()).map((row) => [row.key, row.value]),
    );
    return Object.fromEntries(
      SITE_SETTING_KEYS.map((key) => [key, storedValueByKey.get(key) ?? null]),
    ) as SiteSettingsResponse;
  };

  return {
    getSettings: readSettings,

    async updateSettings(changes) {
      const settingsToSet: [string, string][] = [];
      const keysToClear: string[] = [];
      for (const key of SITE_SETTING_KEYS) {
        const newValue = changes[key];
        if (newValue === undefined) {
          continue;
        }
        if (newValue === null) {
          keysToClear.push(key);
        } else {
          settingsToSet.push([key, newValue]);
        }
      }
      await siteSettingsRepository.saveSettings({ settingsToSet, keysToClear });
      return readSettings();
    },
  };
}
