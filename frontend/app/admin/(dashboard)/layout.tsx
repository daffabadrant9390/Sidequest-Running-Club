import type { ReactNode } from "react";

import { AdminSessionGuard } from "@/features/authentication/components/admin-session-guard";
import { DashboardShell } from "@/features/dashboard/components/dashboard-shell";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AdminSessionGuard>
      <DashboardShell>{children}</DashboardShell>
    </AdminSessionGuard>
  );
}
