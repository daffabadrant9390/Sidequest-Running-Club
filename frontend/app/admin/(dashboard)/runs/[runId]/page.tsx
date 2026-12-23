import { Suspense } from "react";

import { RunDetailSkeleton } from "@/components/ui/skeleton-patterns";
import { RunDetailScreen } from "@/features/weekly-runs/components/run-detail-screen";

// Every admin page sits behind a sign-in check that runs in the browser, so the server render used
// to validate instant navigation cannot reach the page. Skipping the validation here is intended.
export const instant = false;

async function RunDetailContent({ params, searchParams }: PageProps<"/admin/runs/[runId]">) {
  const { runId } = await params;
  const { tab } = await searchParams;
  return (
    <RunDetailScreen
      runId={runId}
      initialTab={tab === "registrations" ? "registrations" : "details"}
    />
  );
}

export default function RunDetailPage(props: PageProps<"/admin/runs/[runId]">) {
  return (
    <Suspense fallback={<RunDetailSkeleton label="Loading the run…" />}>
      <RunDetailContent {...props} />
    </Suspense>
  );
}
