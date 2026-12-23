import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { listRegistrations, type RegistrationListFilter } from "../api/registration-api";

export const REGISTRATIONS_QUERY_KEY = ["registrations"] as const;

export function useRegistrationList(runId: string, filter: RegistrationListFilter) {
  return useQuery({
    queryKey: [...REGISTRATIONS_QUERY_KEY, runId, filter],
    queryFn: () => listRegistrations(runId, filter),
    placeholderData: keepPreviousData,
  });
}
