import { useQuery } from "@tanstack/react-query";

import type { Run } from "@/features/weekly-runs/api/run-schemas";

import { getNextPublishedRun } from "../api/public-weekly-run-api";

export const NEXT_PUBLISHED_RUN_QUERY_KEY = ["public", "weekly-run"] as const;

const REFRESH_EVERY_MS = 60_000;

/**
 * The run people can join (null when none is announced). Pass the run the server read as the
 * first value. It is fetched again every minute and when the visitor returns to the
 * tab, so the spots left and the "run has started" state do not go stale on an open page.
 */
export function useNextPublishedRun(initialRun?: Run | null) {
  return useQuery({
    queryKey: NEXT_PUBLISHED_RUN_QUERY_KEY,
    queryFn: getNextPublishedRun,
    // The server already read the run, so the page shows it at once, even before any script runs.
    ...(initialRun === undefined ? {} : { initialData: initialRun }),
    refetchInterval: REFRESH_EVERY_MS,
    refetchOnWindowFocus: true,
  });
}
