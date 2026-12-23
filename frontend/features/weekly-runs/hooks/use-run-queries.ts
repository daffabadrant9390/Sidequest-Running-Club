import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getRun, listRuns, type RunListFilter } from "../api/weekly-runs-api";

export const RUNS_QUERY_KEY = ["runs"] as const;

/** The runs list. Keeps showing the old page while a new filter or page loads. */
export function useRunList(filter: RunListFilter) {
  return useQuery({
    queryKey: [...RUNS_QUERY_KEY, "list", filter],
    queryFn: () => listRuns(filter),
    placeholderData: keepPreviousData,
  });
}

export function useRun(runId: string) {
  return useQuery({
    queryKey: [...RUNS_QUERY_KEY, "detail", runId],
    queryFn: () => getRun(runId),
  });
}
