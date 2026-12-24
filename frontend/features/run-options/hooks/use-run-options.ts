import { useQuery } from "@tanstack/react-query";

import { listDistanceOptions, listPaceOptions } from "../api/run-option-api";

export const DISTANCE_OPTIONS_QUERY_KEY = ["run-options", "distances"] as const;
export const PACE_OPTIONS_QUERY_KEY = ["run-options", "pace-groups"] as const;

export function useDistanceOptions() {
  return useQuery({ queryKey: DISTANCE_OPTIONS_QUERY_KEY, queryFn: listDistanceOptions });
}

export function usePaceOptions() {
  return useQuery({ queryKey: PACE_OPTIONS_QUERY_KEY, queryFn: listPaceOptions });
}
