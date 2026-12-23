import { Suspense } from "react";

import { MediaRowListSkeleton } from "@/components/ui/skeleton-patterns";
import { RunListScreen } from "@/features/weekly-runs/components/run-list-screen";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

export default function WeeklyRunsPage() {
  return (
    <Suspense fallback={<MediaRowListSkeleton label="Loading runs…" />}>
      <RunListScreen />
    </Suspense>
  );
}
