import { z } from "zod";

export const SITE_SETTING_KEYS = [
  "contactEmail",
  "whatsappNumber",
  "whatsappChannelUrl",
  "instagramHandle",
  "threadsHandle",
  "stravaClubUrl",
  "footerLine",
] as const;

export type SiteSettingKey = (typeof SITE_SETTING_KEYS)[number];

export const siteSettingsSchema = z.object({
  contactEmail: z.string().nullable(),
  whatsappNumber: z.string().nullable(),
  whatsappChannelUrl: z.string().nullable(),
  instagramHandle: z.string().nullable(),
  threadsHandle: z.string().nullable(),
  stravaClubUrl: z.string().nullable(),
  footerLine: z.string().nullable(),
});

export const siteSettingsResponseSchema = z.object({ settings: siteSettingsSchema });

export type SiteSettings = z.infer<typeof siteSettingsSchema>;
