import { Suspense } from "react";

import { PersonRowListSkeleton } from "@/components/ui/skeleton-patterns";
import { UserManagementScreen } from "@/features/user-management/components/user-management-screen";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

export default function UserManagementPage() {
  return (
    <Suspense fallback={<PersonRowListSkeleton label="Loading people…" />}>
      <UserManagementScreen />
    </Suspense>
  );
}
