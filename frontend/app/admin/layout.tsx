import type { Metadata } from "next";
import type { ReactNode } from "react";

/** The dashboard is for the admins. It must never show up in search results. */
export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Sidequest dashboard" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
