import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { listUsers, type UserListFilter } from "../api/user-management-api";

export const USERS_QUERY_KEY = ["users"] as const;

/** The people list. Keeps showing the old page while a new search or page loads. */
export function useUserList(filter: UserListFilter) {
  return useQuery({
    queryKey: [...USERS_QUERY_KEY, filter],
    queryFn: () => listUsers(filter),
    placeholderData: keepPreviousData,
  });
}
