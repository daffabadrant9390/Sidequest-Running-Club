import type { ReactNode } from "react";

/** A template starts over on every page change, so each new page fades in smoothly. */
export default function PublicSiteTemplate({ children }: { children: ReactNode }) {
  return <div className="page-enter flex flex-1 flex-col">{children}</div>;
}
