import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { listContactMessages, type ContactMessageFilter } from "../api/contact-message-api";

export const MESSAGES_QUERY_KEY = ["contact-messages"] as const;

/** The inbox. Keeps showing the old page while a new filter or page loads. */
export function useContactMessageList(filter: ContactMessageFilter) {
  return useQuery({
    queryKey: [...MESSAGES_QUERY_KEY, "list", filter],
    queryFn: () => listContactMessages(filter),
    placeholderData: keepPreviousData,
  });
}

/** How many messages nobody has opened yet, for the badge in the menu. */
export function useNewMessageCount() {
  return useQuery({
    queryKey: [...MESSAGES_QUERY_KEY, "new-count"],
    queryFn: async () =>
      (await listContactMessages({ status: "new", page: 1, pageSize: 1 })).newCount,
    refetchInterval: 60_000,
  });
}
