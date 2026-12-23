"use client";

import { useQuery } from "@tanstack/react-query";

import { getCurrentUser } from "../api/authentication-api";

export const CURRENT_USER_QUERY_KEY = ["current-user"] as const;

/** The signed-in person, or null when nobody is signed in. */
export function useCurrentUser() {
  return useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 60_000,
  });
}
