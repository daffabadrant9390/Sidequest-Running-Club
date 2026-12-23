import { requestJson } from "@/lib/api/request-json";

import { siteSettingsResponseSchema, type SiteSettings } from "./site-settings-schemas";

export async function getSiteSettings(): Promise<SiteSettings> {
  const { settings } = await requestJson({
    path: "/api/settings",
    responseSchema: siteSettingsResponseSchema,
  });
  return settings;
}

/** A value of null clears that setting. */
export async function updateSiteSettings(changes: SiteSettings): Promise<SiteSettings> {
  const { settings } = await requestJson({
    path: "/api/settings",
    method: "PATCH",
    body: changes,
    responseSchema: siteSettingsResponseSchema,
  });
  return settings;
}
