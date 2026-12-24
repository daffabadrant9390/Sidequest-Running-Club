import type { ReactNode } from "react";

import { SiteShell } from "@/components/site/site-shell";

export default function PublicSiteLayout({ children }: { children: ReactNode }) {
  return (
    <SiteShell>
      {/* Without JavaScript nothing can scroll into view, so everything is shown at once. */}
      <noscript>
        <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      {children}
    </SiteShell>
  );
}
