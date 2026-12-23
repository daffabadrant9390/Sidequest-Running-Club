import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { formatRunDate } from "@/lib/format-run-date";

const NO_RUN_TITLE = "Weekly run";
const NO_RUN_DESCRIPTION =
  "Join this week's Sidequest run in Jakarta. No pace. No pressure. Just run. The next run is announced here.";

/** The title and description of the Weekly Run page. They name the run, its day and its place. */
export function describeWeeklyRunPage(run: Run | null): { title: string; description: string } {
  if (!run) {
    return { title: NO_RUN_TITLE, description: NO_RUN_DESCRIPTION };
  }
  const when = `${formatRunDate(run.runDate)} at ${run.kumpulTime}`;
  return {
    title: `${run.title}, ${formatRunDate(run.runDate)}`,
    description: `Join ${run.title} with Sidequest Running Club on ${when}. Meet at ${run.meetingPointName}, Jakarta. No pace. No pressure. Just run.`,
  };
}
