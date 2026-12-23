import { useQuery } from "@tanstack/react-query";

import { getOverview } from "../api/overview-api";

export const OVERVIEW_QUERY_KEY = ["overview"] as const;

export function useOverview() {
  return useQuery({ queryKey: OVERVIEW_QUERY_KEY, queryFn: getOverview });
}
