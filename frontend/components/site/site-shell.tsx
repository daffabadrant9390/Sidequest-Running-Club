import type { ReactNode } from "react";

import { getPublicSettings } from "@/features/public-site/api/public-site-api";
import { buildSiteLinks } from "@/lib/site-links";

import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { SiteLinksProvider } from "./site-links-provider";

/** The frame around every public page: header, page content and footer. */
export async function SiteShell({ children }: { children: ReactNode }) {
  const links = buildSiteLinks(await getPublicSettings());

  return (
    <SiteLinksProvider links={links}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-foreground"
      >
        Skip to the content
      </a>
      <SiteHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter links={links} />
    </SiteLinksProvider>
  );
}
