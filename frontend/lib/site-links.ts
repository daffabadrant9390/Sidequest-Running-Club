import type { SiteSettings } from "@/features/site-settings/api/site-settings-schemas";

/** The account of the club on Instagram. The settings screen of the dashboard can change it. */
export const DEFAULT_INSTAGRAM_HANDLE = "sidequestrunners";

export interface SiteLinks {
  instagramHandle: string;
  instagramUrl: string;
  threadsUrl: string | null;
  whatsappChannelUrl: string | null;
  /** A chat with the club on WhatsApp, from the number in the settings. */
  whatsappChatUrl: string | null;
  stravaClubUrl: string | null;
  contactEmail: string | null;
  footerLine: string | null;
}

/** The addresses the public pages link to, from the settings the admins keep in the dashboard. */
export function buildSiteLinks(settings: SiteSettings | null): SiteLinks {
  const instagramHandle = settings?.instagramHandle || DEFAULT_INSTAGRAM_HANDLE;
  return {
    instagramHandle,
    instagramUrl: `https://www.instagram.com/${instagramHandle}`,
    threadsUrl: settings?.threadsHandle
      ? `https://www.threads.net/@${settings.threadsHandle}`
      : null,
    whatsappChannelUrl: settings?.whatsappChannelUrl || null,
    whatsappChatUrl: settings?.whatsappNumber
      ? `https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}`
      : null,
    stravaClubUrl: settings?.stravaClubUrl || null,
    contactEmail: settings?.contactEmail || null,
    footerLine: settings?.footerLine || null,
  };
}

/** The links before the settings are known, or when they cannot be loaded. */
export const FALLBACK_SITE_LINKS: SiteLinks = buildSiteLinks(null);
