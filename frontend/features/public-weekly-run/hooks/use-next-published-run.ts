import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import type { Run } from "@/features/weekly-runs/api/run-schemas";

import { getNextPublishedRun } from "../api/public-weekly-run-api";

export const NEXT_PUBLISHED_RUN_QUERY_KEY = ["public", "weekly-run"] as const;

const REFRESH_EVERY_MS = 60_000;

function subscribeToNothing() {
  return () => {};
}

/** False while the server builds the page and during hydration, true once the browser runs it. */
function useIsRunningInBrowser(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

/**
 * The run people can join (null when none is announced). Pass the run the server read as the
 * first value: the page shows it at once, even before any script runs, and the browser then
 * fetches it again every minute and when the visitor returns to the tab, so the spots left and
 * the "run has started" state do not go stale on an open page.
 *
 * With a run from the server the first fetch waits until the browser runs the page. Starting it
 * earlier would read the clock while the server builds the page, which a prebuilt page must not do.
 */
export function useNextPublishedRun(initialRun?: Run | null) {
  const isRunningInBrowser = useIsRunningInBrowser();
  const query = useQuery({
    queryKey: NEXT_PUBLISHED_RUN_QUERY_KEY,
    queryFn: getNextPublishedRun,
    enabled: initialRun === undefined || isRunningInBrowser,
    refetchInterval: REFRESH_EVERY_MS,
    refetchOnWindowFocus: true,
  });

  const run = query.data === undefined ? initialRun : query.data;
  return {
    data: run,
    isPending: run === undefined && query.isPending,
    // A failed refresh does not replace a run that is already on the page.
    isError: run === undefined && query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
