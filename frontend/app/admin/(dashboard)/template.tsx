import type { ReactNode } from "react";

/** A template starts over on every page change, so each new page fades in smoothly. */
export default function DashboardTemplate({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
