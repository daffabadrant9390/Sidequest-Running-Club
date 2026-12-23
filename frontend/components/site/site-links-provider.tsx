"use client";

import { createContext, useContext, type ReactNode } from "react";

import { FALLBACK_SITE_LINKS, type SiteLinks } from "@/lib/site-links";

const SiteLinksContext = createContext<SiteLinks>(FALLBACK_SITE_LINKS);

/** Hands the links from the settings to client components of the public site. */
export function SiteLinksProvider({ links, children }: { links: SiteLinks; children: ReactNode }) {
  return <SiteLinksContext.Provider value={links}>{children}</SiteLinksContext.Provider>;
}

export function useSiteLinks(): SiteLinks {
  return useContext(SiteLinksContext);
}
