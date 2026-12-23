import { useQuery } from "@tanstack/react-query";

import { getSiteSettings } from "../api/site-settings-api";

export const SITE_SETTINGS_QUERY_KEY = ["site-settings"] as const;

export function useSiteSettings() {
  return useQuery({ queryKey: SITE_SETTINGS_QUERY_KEY, queryFn: getSiteSettings });
}
