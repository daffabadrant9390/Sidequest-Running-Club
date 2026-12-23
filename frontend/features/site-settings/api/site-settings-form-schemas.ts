import { z } from "zod";

import type { SiteSettings } from "./site-settings-schemas";

function isWebAddress(text: string): boolean {
  try {
    const { protocol } = new URL(text);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

const optionalWebAddress = z
  .string()
  .trim()
  .refine((text) => text === "" || isWebAddress(text), {
    message: "Enter a web address that starts with https://.",
  })
  .refine((text) => text.length <= 500, { message: "The address is too long." });

const optionalHandle = z
  .string()
  .trim()
  .refine((text) => text === "" || /^@?[A-Za-z0-9._]{1,30}$/.test(text), {
    message: "Use letters, numbers, dots and underscores only, for example sidequestrunners.",
  });

export const siteSettingsFormSchema = z.object({
  contactEmail: z
    .string()
    .trim()
    .refine((text) => text === "" || z.email().safeParse(text).success, {
      message: "Enter a valid email address, for example hello@sidequest.id.",
    }),
  whatsappNumber: z
    .string()
    .trim()
    .refine((text) => text === "" || /^(\+62|62|0)8\d{7,12}$/.test(text.replace(/[\s-]/g, "")), {
      message: "Enter an Indonesian mobile number, for example 08123456789.",
    }),
  whatsappChannelUrl: optionalWebAddress,
  instagramHandle: optionalHandle,
  threadsHandle: optionalHandle,
  stravaClubUrl: optionalWebAddress,
  footerLine: z.string().trim().max(200, "Use at most 200 characters."),
});

export type SiteSettingsFormValues = z.infer<typeof siteSettingsFormSchema>;

export function toSiteSettingsFormValues(settings: SiteSettings): SiteSettingsFormValues {
  return {
    contactEmail: settings.contactEmail ?? "",
    whatsappNumber: settings.whatsappNumber ?? "",
    whatsappChannelUrl: settings.whatsappChannelUrl ?? "",
    instagramHandle: settings.instagramHandle ?? "",
    threadsHandle: settings.threadsHandle ?? "",
    stravaClubUrl: settings.stravaClubUrl ?? "",
    footerLine: settings.footerLine ?? "",
  };
}

/** Empty fields become null, which clears the setting on the server. */
export function toSiteSettingsRequestBody(values: SiteSettingsFormValues): SiteSettings {
  const emptyToNull = (text: string) => (text.trim() === "" ? null : text.trim());
  return {
    contactEmail: emptyToNull(values.contactEmail),
    whatsappNumber: emptyToNull(values.whatsappNumber),
    whatsappChannelUrl: emptyToNull(values.whatsappChannelUrl),
    instagramHandle: emptyToNull(values.instagramHandle),
    threadsHandle: emptyToNull(values.threadsHandle),
    stravaClubUrl: emptyToNull(values.stravaClubUrl),
    footerLine: emptyToNull(values.footerLine),
  };
}
